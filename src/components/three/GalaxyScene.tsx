import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { GalaxyInfo } from '@/types/astronomy';
import { GRAPHICS_PRESETS, useSettingsStore } from '@/store/useSettingsStore';
import { seededRandom } from '@/lib/utils';
import { getGlowSpriteTexture } from '@/lib/textures';

export type GalaxyCameraPreset = 'cinematic' | 'top' | 'side' | 'core';

// Smooth circular GLSL star shader with soft core + Gaussian halo (replaces flat square sprites)
const GALAXY_STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (185.0 / max(4.0, -mvPos.z));
    gl_PointSize = clamp(gl_PointSize, 1.4, 20.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GALAXY_STAR_FRAG = /* glsl */ `
  varying vec3 vColor;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    float core = exp(-d * d * 28.0);
    float halo = exp(-d * d * 6.2) * 0.42;
    float alpha = clamp(core + halo, 0.0, 1.0);
    gl_FragColor = vec4(vColor * (core * 1.35 + halo * 0.9), alpha);
  }
`;

interface GalaxySceneProps {
  galaxy: GalaxyInfo;
  densityMultiplier: number;
  rotationSpeed: number;
  showSolarMarker: boolean;
  showLabels: boolean;
  cameraPreset: GalaxyCameraPreset;
  presetSignal: number;
}

export function GalaxyScene({
  galaxy,
  densityMultiplier,
  rotationSpeed,
  showSolarMarker,
  showLabels,
  cameraPreset,
  presetSignal,
}: GalaxySceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const cameraSensitivity = useSettingsStore((s) => s.cameraSensitivity);

  const starCount = Math.round(
    GRAPHICS_PRESETS[graphicsQuality].galaxyStars * Math.max(0.25, Math.min(1.8, densityMultiplier))
  );

  // Target camera position based on selected preset
  const desiredCam = useRef(new THREE.Vector3(0, 18, 28));
  const desiredTarget = useRef(new THREE.Vector3(0, 0, 0));
  const transitionFrames = useRef(0);

  useEffect(() => {
    const camPositions: Record<GalaxyCameraPreset, [number, number, number]> = {
      cinematic: [14, 17, 29],
      top: [0, 38, 0.5],
      side: [0, 2.2, 34],
      core: [2.5, 4.5, 10.5],
    };
    const tgt = camPositions[cameraPreset];
    desiredCam.current.set(tgt[0], tgt[1], tgt[2]);
    desiredTarget.current.set(0, 0, 0);
    transitionFrames.current = 90;
  }, [cameraPreset, presetSignal, galaxy.id]);

  const { geometry, dustGeo, nebulaGeo } = useMemo(() => {
    const rand = seededRandom(galaxy.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 17, 91));
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);

    const cCore = new THREE.Color(galaxy.coreColor);
    const cArm = new THREE.Color(galaxy.armColor);
    const cOuter = new THREE.Color(galaxy.outerColor);
    const cHotBlue = new THREE.Color('#a8d8ff');
    const cWarmGold = new THREE.Color('#ffd391');
    const maxRadius = 18;

    for (let i = 0; i < starCount; i++) {
      // Mix of dense bulge stars + spiral disk stars
      const isBulge = i < starCount * 0.22;
      const r = isBulge ? Math.pow(rand(), 2.2) * 5.2 : Math.pow(rand(), 1.15) * maxRadius;
      const armIndex = i % galaxy.armCount;
      const baseAngle = isBulge ? rand() * Math.PI * 2 : (armIndex / galaxy.armCount) * Math.PI * 2;
      const spinAngle = isBulge ? 0 : (r / maxRadius) * galaxy.spiralTightness * Math.PI;
      const spread = (0.28 + (r / maxRadius) * 1.12) * (galaxy.id === 'sombrero' ? 0.55 : 1);

      const randomX = (rand() + rand() + rand() - 1.5) * spread * 1.48;
      const randomZ = (rand() + rand() + rand() - 1.5) * spread * 1.48;
      const bulgeThickness = galaxy.id === 'sombrero' ? 2.5 : 1.25;
      const yScale = isBulge ? bulgeThickness * Math.exp(-r / 2.2) : Math.exp(-r / 4.5) * 0.85 + 0.22;
      const randomY = (rand() - 0.5) * 2.0 * yScale;

      const angle = baseAngle + spinAngle;
      positions[i * 3] = Math.cos(angle) * r + randomX;
      positions[i * 3 + 1] = randomY;
      positions[i * 3 + 2] = Math.sin(angle) * r + randomZ;

      const t = Math.min(1, r / maxRadius);
      const color = cCore.clone();
      if (isBulge) {
        color.lerp(cWarmGold, rand() * 0.45);
      } else if (t < 0.42) {
        color.lerp(cArm, t / 0.42);
      } else {
        color.copy(cArm).lerp(cOuter, (t - 0.42) / 0.58);
      }
      // Subtle random stellar temperature shift
      if (rand() > 0.84) color.lerp(cHotBlue, 0.5);
      else if (rand() < 0.14) color.lerp(cWarmGold, 0.45);

      const bright = isBulge ? 0.72 + rand() * 0.35 : 0.48 + Math.pow(rand(), 1.3) * 0.62;
      colors[i * 3] = color.r * bright;
      colors[i * 3 + 1] = color.g * bright;
      colors[i * 3 + 2] = color.b * bright;
      sizes[i] = isBulge ? 0.85 + rand() * 1.35 : 0.55 + Math.pow(rand(), 3.2) * 2.6;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    // Soft ionized nebula knots along arms
    const nebCount = Math.round(starCount * 0.035);
    const nPos = new Float32Array(nebCount * 3);
    const nCol = new Float32Array(nebCount * 3);
    const nSize = new Float32Array(nebCount);
    const cNeb = new THREE.Color(galaxy.dustColor);
    const cArmNeb = new THREE.Color(galaxy.armColor);
    for (let i = 0; i < nebCount; i++) {
      const r = 2.8 + rand() * (maxRadius - 4.0);
      const armIndex = i % galaxy.armCount;
      const angle = (armIndex / galaxy.armCount) * Math.PI * 2 + (r / maxRadius) * galaxy.spiralTightness * Math.PI + (rand() - 0.5) * 0.28;
      nPos[i * 3] = Math.cos(angle) * r;
      nPos[i * 3 + 1] = (rand() - 0.5) * 0.5;
      nPos[i * 3 + 2] = Math.sin(angle) * r;
      const c = rand() > 0.4 ? cNeb : cArmNeb;
      nCol[i * 3] = c.r * 0.65;
      nCol[i * 3 + 1] = c.g * 0.65;
      nCol[i * 3 + 2] = c.b * 0.65;
      nSize[i] = 2.6 + rand() * 3.8;
    }
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
    ng.setAttribute('aColor', new THREE.BufferAttribute(nCol, 3));
    ng.setAttribute('aSize', new THREE.BufferAttribute(nSize, 1));

    // Dark warm dust lanes hugging inner edges of spiral arms
    const dustCount = Math.round(starCount * 0.04);
    const dPos = new Float32Array(dustCount * 3);
    const dCol = new Float32Array(dustCount * 3);
    const cDust = new THREE.Color('#47332b');
    for (let i = 0; i < dustCount; i++) {
      const r = 2.2 + rand() * (maxRadius - 3.0);
      const armIndex = i % galaxy.armCount;
      const angle = (armIndex / galaxy.armCount) * Math.PI * 2 + (r / maxRadius) * galaxy.spiralTightness * Math.PI - 0.14 + (rand() - 0.5) * 0.16;
      dPos[i * 3] = Math.cos(angle) * r;
      dPos[i * 3 + 1] = (rand() - 0.5) * 0.28;
      dPos[i * 3 + 2] = Math.sin(angle) * r;
      dCol[i * 3] = cDust.r;
      dCol[i * 3 + 1] = cDust.g;
      dCol[i * 3 + 2] = cDust.b;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dg.setAttribute('color', new THREE.BufferAttribute(dCol, 3));

    return { geometry: g, dustGeo: dg, nebulaGeo: ng };
  }, [galaxy, starCount]);

  const starMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) } },
        vertexShader: GALAXY_STAR_VERT,
        fragmentShader: GALAXY_STAR_FRAG,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    []
  );

  const nebulaMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) } },
        vertexShader: GALAXY_STAR_VERT,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          void main() {
            vec2 c = gl_PointCoord - vec2(0.5);
            float d = length(c);
            if (d > 0.5) discard;
            float glow = exp(-d * d * 7.5);
            gl_FragColor = vec4(vColor, glow * 0.14);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      dustGeo.dispose();
      nebulaGeo.dispose();
      starMat.dispose();
      nebulaMat.dispose();
    };
  }, [geometry, dustGeo, nebulaGeo, starMat, nebulaMat]);

  const glowTex = useMemo(() => getGlowSpriteTexture(), []);

  useFrame((_, delta) => {
    if (!reducedMotion && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.036 * rotationSpeed;
    }
    if (transitionFrames.current > 0 && controlsRef.current) {
      const alpha = reducedMotion ? 1 : Math.min(1, delta * 4.5);
      camera.position.lerp(desiredCam.current, alpha);
      controlsRef.current.target.lerp(desiredTarget.current, alpha);
      controlsRef.current.update();
      transitionFrames.current--;
    }
  });

  const tiltRad = (galaxy.tiltDeg * Math.PI) / 180;

  return (
    <>
      <group ref={groupRef} rotation={[tiltRad, 0, 0]}>
        <points geometry={nebulaGeo} material={nebulaMat} />
        <points geometry={dustGeo}>
          <pointsMaterial size={1.1} map={glowTex} vertexColors transparent opacity={0.18} depthWrite={false} />
        </points>
        <points geometry={geometry} material={starMat} />

        {/* Luminous Galactic Bulge / Core */}
        <sprite scale={[galaxy.coreSize * 6.5, galaxy.coreSize * 4.4, 1]}>
          <spriteMaterial
            map={glowTex}
            color={galaxy.coreColor}
            transparent
            opacity={0.78}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>

        {galaxy.id === 'milky-way' && showSolarMarker && (
          <group position={[8.6, 0.15, 2.2]}>
            <mesh>
              <sphereGeometry args={[0.16, 16, 16]} />
              <meshBasicMaterial color="#22d3ee" />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.38, 0.48, 32]} />
              <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} transparent opacity={0.9} />
            </mesh>
            {showLabels && (
              <Html position={[0, 0.78, 0]} center style={{ pointerEvents: 'none' }}>
                <div className="whitespace-nowrap rounded border border-cyan-400/50 bg-[#030b14]/88 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                  Solar System (~26.7k ly)
                </div>
              </Html>
            )}
          </group>
        )}

        {showLabels && (
          <Html position={[0, galaxy.coreSize + 1.35, 0]} center style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded border border-amber-300/35 bg-[#090602]/80 px-2 py-0.5 font-mono text-[10px] text-amber-200">
              Galactic Core
            </div>
          </Html>
        )}
      </group>

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.65 * cameraSensitivity}
        zoomSpeed={0.9 * cameraSensitivity}
        minDistance={4.5}
        maxDistance={72}
        onStart={() => {
          transitionFrames.current = 0;
        }}
      />
    </>
  );
}
