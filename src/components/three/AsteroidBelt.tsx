import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRAPHICS_PRESETS, useSettingsStore } from '@/store/useSettingsStore';
import { seededRandom } from '@/lib/utils';

interface AsteroidBeltProps {
  innerRadius?: number;
  outerRadius?: number;
  speed?: number;
}

export function AsteroidBelt({ innerRadius = 17.6, outerRadius = 20.6, speed = 0.015 }: AsteroidBeltProps) {
  const instRef = useRef<THREE.InstancedMesh>(null);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const count = GRAPHICS_PRESETS[graphicsQuality].asteroidCount;

  const geo = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#8f8880',
        roughness: 0.92,
        metalness: 0.12,
      }),
    []
  );

  useEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    const rand = seededRandom(88421);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const r = innerRadius + rand() * (outerRadius - innerRadius);
      const y = (rand() - 0.5) * 1.15;
      dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      const s = 0.03 + rand() * 0.085;
      dummy.scale.set(s * (0.7 + rand() * 0.6), s * (0.6 + rand() * 0.6), s * (0.7 + rand() * 0.6));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [count, innerRadius, outerRadius]);

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat]);

  useFrame((_, delta) => {
    if (!reducedMotion && instRef.current) {
      instRef.current.rotation.y += delta * speed;
    }
  });

  return <instancedMesh ref={instRef} args={[geo, mat, count]} />;
}
