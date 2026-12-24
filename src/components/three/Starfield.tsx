import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRAPHICS_PRESETS, useSettingsStore } from '@/store/useSettingsStore';
import { loadCachedTexture } from '@/lib/realTextures';
import { seededRandom } from '@/lib/utils';

const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vTwinkle;
  uniform float uTime;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    vTwinkle = 0.85 + 0.15 * sin(uTime * 1.3 + position.x * 0.17 + position.y * 0.23);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (280.0 / max(20.0, -mvPos.z));
    gl_PointSize = clamp(gl_PointSize, 1.2, 7.5);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const STAR_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    float core = exp(-d * d * 24.0);
    float halo = exp(-d * d * 6.5) * 0.35;
    float alpha = (core + halo) * vTwinkle;
    gl_FragColor = vec4(vColor * (core * 1.2 + halo), alpha);
  }
`;

interface StarfieldProps {
  radius?: number;
  countMultiplier?: number;
  drift?: boolean;
  showMilkyWayBackdrop?: boolean;
}

export function Starfield({
  radius = 260,
  countMultiplier = 1,
  drift = true,
  showMilkyWayBackdrop = true,
}: StarfieldProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const starDensity = useSettingsStore((s) => s.starDensity);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);

  const count = Math.max(400, Math.round(GRAPHICS_PRESETS[graphicsQuality].starCount * starDensity * countMultiplier));

  const skyTex = useMemo(
    () => (showMilkyWayBackdrop ? loadCachedTexture('/textures/2k_stars_milky_way.jpg', true) : null),
    [showMilkyWayBackdrop]
  );

  const geometry = useMemo(() => {
    const rand = seededRandom(202501);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const palette = [
      new THREE.Color('#a8d0ff'), // O/B blue-white
      new THREE.Color('#ffffff'), // A white
      new THREE.Color('#eef4ff'), // F
      new THREE.Color('#fff1d2'), // G yellow-white
      new THREE.Color('#ffcca0'), // K/M warm
    ];

    for (let i = 0; i < count; i++) {
      const r = radius * (0.55 + rand() * 0.85);
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[Math.floor(rand() * palette.length)];
      const brightness = 0.52 + Math.pow(rand(), 1.4) * 0.58;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
      sizes[i] = 1.1 + Math.pow(rand(), 3.2) * 3.8;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    return geo;
  }, [count, radius]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        },
        vertexShader: STAR_VERT,
        fragmentShader: STAR_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    if (!reducedMotion) {
      material.uniforms.uTime.value += delta;
      if (drift && pointsRef.current) {
        pointsRef.current.rotation.y += delta * 0.003;
      }
    }
  });

  return (
    <group>
      {skyTex && (
        <mesh>
          <sphereGeometry args={[Math.max(420, radius * 1.9), 32, 32]} />
          <meshBasicMaterial map={skyTex} side={THREE.BackSide} color="#28354d" depthWrite={false} />
        </mesh>
      )}
      <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}
