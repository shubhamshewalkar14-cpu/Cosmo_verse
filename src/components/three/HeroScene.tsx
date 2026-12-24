import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Starfield } from '@/components/three/Starfield';
import { PlanetMesh } from '@/components/three/PlanetMesh';
import { getBodyById } from '@/data/planets';
import { loadCachedTexture } from '@/lib/realTextures';
import { useSettingsStore } from '@/store/useSettingsStore';

export function HeroScene() {
  const earth = getBodyById('earth');
  const moonPivot = useRef<THREE.Group>(null);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const moonMap = useMemo(() => loadCachedTexture('/textures/2k_moon.jpg', true), []);

  useFrame((_, delta) => {
    if (!reducedMotion && moonPivot.current) {
      moonPivot.current.rotation.y += delta * 0.12;
    }
  });

  return (
    <>
      <ambientLight intensity={0.14} color="#a8c9ff" />
      <directionalLight position={[12, 4, 12]} intensity={2.6} color="#fff7eb" />
      <directionalLight position={[-10, -3, -8]} intensity={0.32} color="#3b82f6" />

      <Starfield radius={180} countMultiplier={1.1} />

      <group position={[1.5, -0.1, 0]} scale={1.2}>
        <PlanetMesh
          body={earth}
          radius={2.2}
          rotationSpeed={0.45}
          sunPosition={[12, 4, 12]}
          lightingMode="realistic"
        />

        {/* Subtle orbital ring */}
        <mesh rotation={[Math.PI / 2 - 0.14, 0, 0]}>
          <ringGeometry args={[3.98, 4.01, 128]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.18} side={THREE.DoubleSide} />
        </mesh>

        {/* Orbiting Moon */}
        <group ref={moonPivot} rotation={[0.08, 0.7, 0]}>
          <mesh position={[4.0, 0, 0]}>
            <sphereGeometry args={[0.48, 48, 48]} />
            <meshStandardMaterial map={moonMap} roughness={0.94} />
          </mesh>
        </group>
      </group>

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.24}
        minPolarAngle={Math.PI * 0.35}
        maxPolarAngle={Math.PI * 0.65}
      />
    </>
  );
}
