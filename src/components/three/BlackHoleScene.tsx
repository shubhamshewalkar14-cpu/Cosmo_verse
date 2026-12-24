import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { BlackHolePreset } from '@/types/astronomy';
import { Starfield } from '@/components/three/Starfield';
import { useSettingsStore } from '@/store/useSettingsStore';
import { seededRandom } from '@/lib/utils';

const DISK_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DISK_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorInner;
  uniform vec3 uColorOuter;
  uniform float uIntensity;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.1;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r < 0.255 || r > 1.0) discard;

    float angle = atan(p.y, p.x);
    float shear = angle - uTime * (1.8 / (0.32 + r)) + r * 7.5;
    float s1 = fbm(vec2(r * 13.0, shear * 1.4));
    float s2 = fbm(vec2(r * 24.0, shear * 2.8));
    float filaments = sin(r * 44.0 + s1 * 5.0 - uTime * 1.2) * 0.5 + 0.5;

    // Relativistic Doppler beaming approximation (brighter approaching side)
    float doppler = 0.58 + 0.62 * smoothstep(-0.85, 0.85, -p.x);

    float heat = clamp(1.0 - (r - 0.255) / 0.745, 0.0, 1.0);
    float innerEdge = smoothstep(0.255, 0.30, r);
    float photonPeak = exp(-pow((r - 0.282) * 28.0, 2.0)) * 0.85;
    float outerFade = 1.0 - smoothstep(0.68, 1.0, r);

    vec3 col = mix(uColorOuter, uColorInner, pow(heat, 1.5) * 0.9 + s1 * 0.2);
    col += vec3(1.15, 0.98, 0.78) * photonPeak;

    float alpha = innerEdge * outerFade * (0.42 + s1 * 0.34 + s2 * 0.2 + filaments * 0.16) + photonPeak * 0.45;
    gl_FragColor = vec4(col * (1.05 + uIntensity * 1.25) * doppler, clamp(alpha * uIntensity, 0.0, 0.98));
  }
`;

const LENSING_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LENSING_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float ndv = abs(dot(vNormal, vViewDir));
    float photonRing = exp(-pow((ndv - 0.18) * 18.0, 2.0)) * 1.85;
    float outerHalo = pow(1.0 - smoothstep(0.08, 0.65, ndv), 3.4) * 0.8;
    vec3 col = uColor * (photonRing + outerHalo) * uIntensity;
    gl_FragColor = vec4(col, clamp((photonRing * 0.92 + outerHalo * 0.35) * uIntensity, 0.0, 0.96));
  }
`;

// Smooth circular particle shader for orbiting accretion dust
const PARTICLE_VERT = /* glsl */ `
  attribute vec3 aColor;
  varying vec3 vColor;
  void main() {
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(24.0 / max(2.0, -mvPos.z), 1.5, 6.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    float a = exp(-d * d * 14.0);
    gl_FragColor = vec4(vColor, a * 0.85);
  }
`;

function kelvinToColor(kelvin: number, fallbackHex: string): THREE.Color {
  // Approximate visual color temperature shift for disk plasma
  if (kelvin < 4500) return new THREE.Color('#ff7a33');
  if (kelvin < 7500) return new THREE.Color(fallbackHex);
  if (kelvin < 13000) return new THREE.Color('#cce8ff');
  return new THREE.Color('#7db8ff');
}

interface BlackHoleSceneProps {
  preset: BlackHolePreset;
  diskIntensity: number;
  diskTemperatureK: number;
  simSpeed: number;
  visualScale: number;
  inclinationDeg: number;
}

export function BlackHoleScene({
  preset,
  diskIntensity,
  diskTemperatureK,
  simSpeed,
  visualScale,
  inclinationDeg,
}: BlackHoleSceneProps) {
  const particleRef = useRef<THREE.Points>(null);
  const { camera } = useThree();
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const cameraSensitivity = useSettingsStore((s) => s.cameraSensitivity);

  const innerColor = useMemo(() => kelvinToColor(diskTemperatureK, preset.diskColorInner), [diskTemperatureK, preset.diskColorInner]);

  const diskMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColorInner: { value: innerColor.clone() },
          uColorOuter: { value: new THREE.Color(preset.diskColorOuter) },
          uIntensity: { value: diskIntensity },
        },
        vertexShader: DISK_VERT,
        fragmentShader: DISK_FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [preset.diskColorOuter]
  );

  const lensingMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: innerColor.clone().lerp(new THREE.Color(preset.diskColorOuter), 0.35) },
          uIntensity: { value: diskIntensity },
        },
        vertexShader: LENSING_VERT,
        fragmentShader: LENSING_FRAG,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide,
      }),
    [preset.diskColorOuter]
  );

  const particleGeo = useMemo(() => {
    const rand = seededRandom(55123);
    const count = 3200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const outer = new THREE.Color(preset.diskColorOuter);
    for (let i = 0; i < count; i++) {
      const r = 2.55 + Math.pow(rand(), 1.2) * 6.0;
      const a = rand() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (rand() - 0.5) * (0.14 + (r - 2.55) * 0.06);
      pos[i * 3 + 2] = Math.sin(a) * r;
      const c = innerColor.clone().lerp(outer, (r - 2.55) / 6.0);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    return geo;
  }, [innerColor, preset.diskColorOuter]);

  const particleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PARTICLE_VERT,
        fragmentShader: PARTICLE_FRAG,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    []
  );

  useEffect(() => {
    diskMat.uniforms.uIntensity.value = diskIntensity;
    diskMat.uniforms.uColorInner.value.copy(innerColor);
    lensingMat.uniforms.uIntensity.value = diskIntensity;
    lensingMat.uniforms.uColor.value.copy(innerColor).lerp(new THREE.Color(preset.diskColorOuter), 0.35);
  }, [diskIntensity, innerColor, preset.diskColorOuter, diskMat, lensingMat]);

  // Adjust camera height when inclination slider moves
  useEffect(() => {
    const dist = Math.max(10, camera.position.length());
    const rad = (inclinationDeg * Math.PI) / 180;
    camera.position.set(0, Math.sin(rad) * dist, Math.cos(rad) * dist);
    camera.lookAt(0, 0, 0);
  }, [inclinationDeg]);

  useEffect(() => {
    return () => {
      diskMat.dispose();
      lensingMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    };
  }, [diskMat, lensingMat, particleGeo, particleMat]);

  useFrame((_, delta) => {
    const step = reducedMotion ? 0 : delta * simSpeed;
    diskMat.uniforms.uTime.value += step * 0.85;
    if (particleRef.current) {
      particleRef.current.rotation.y += step * 0.36;
    }
  });

  return (
    <>
      <Starfield radius={180} countMultiplier={1.25} drift={false} />

      <group scale={visualScale}>
        {/* Dark Event Horizon */}
        <mesh>
          <sphereGeometry args={[2.05, 64, 64]} />
          <meshBasicMaterial color="#000000" />
        </mesh>

        {/* Crisp Photon Ring & Gravitational Lensing Halo */}
        <mesh material={lensingMat}>
          <sphereGeometry args={[2.68, 64, 64]} />
        </mesh>

        {/* Warped rear-disk vertical arc (gravitational lensing approximation) */}
        <mesh rotation={[0.04, 0, 0]} material={diskMat} scale={[0.58, 0.58, 1]}>
          <planeGeometry args={[15.0, 15.0, 1, 1]} />
        </mesh>

        {/* Main Equatorial Accretion Disk */}
        <mesh rotation={[-Math.PI / 2 + 0.1, 0, 0]} material={diskMat}>
          <planeGeometry args={[17.2, 17.2, 1, 1]} />
        </mesh>

        {/* Smooth circular orbiting plasma particles */}
        <points ref={particleRef} geometry={particleGeo} material={particleMat} rotation={[0.1, 0, 0]} />

        {/* Subtle Einstein distortion ring */}
        <mesh>
          <ringGeometry args={[2.08, 2.24, 96]} />
          <meshBasicMaterial color={innerColor} transparent opacity={0.42 * diskIntensity} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>

        {/* Relativistic Plasma Jets (M87*, Cygnus X-1) */}
        {preset.hasRelativisticJets && (
          <group rotation={[0.1, 0, 0]}>
            <mesh position={[0, 7.8, 0]}>
              <cylinderGeometry args={[0.06, 0.72, 13.5, 32, 1, true]} />
              <meshBasicMaterial
                color={innerColor}
                transparent
                opacity={0.22 * diskIntensity}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, -7.8, 0]} rotation={[Math.PI, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.72, 13.5, 32, 1, true]} />
              <meshBasicMaterial
                color={innerColor}
                transparent
                opacity={0.22 * diskIntensity}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}
      </group>

      <OrbitControls
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.65 * cameraSensitivity}
        zoomSpeed={0.9 * cameraSensitivity}
        minDistance={5.2}
        maxDistance={44}
      />
    </>
  );
}
