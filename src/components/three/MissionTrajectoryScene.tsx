import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { SpaceMission } from '@/types/mission';
import { Starfield } from '@/components/three/Starfield';

export function MissionTrajectoryScene({ mission }: { mission: SpaceMission }) {
  const probeRef = useRef<THREE.Mesh>(null);
  const tRef = useRef(0);

  const curve = useMemo(() => {
    switch (mission.trajectoryType) {
      case 'lunar-transfer':
        return new THREE.CatmullRomCurve3([
          new THREE.Vector3(-4.2, 0, 0),
          new THREE.Vector3(-2.6, 0.8, 2.2),
          new THREE.Vector3(1.2, 0.4, 2.6),
          new THREE.Vector3(3.8, 0, 0.6),
          new THREE.Vector3(4.3, 0, -0.4),
        ]);
      case 'lagrange-l1':
        return new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.8, 0, 0),
          new THREE.Vector3(0.4, 0.5, 1.3),
          new THREE.Vector3(-1.1, 0.6, 0.9),
          new THREE.Vector3(-1.5, 0, 0),
          new THREE.Vector3(-1.1, -0.6, -0.9),
          new THREE.Vector3(-1.5, 0.5, 0.8),
        ]);
      case 'lagrange-l2':
        return new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.2, 0, 0),
          new THREE.Vector3(0.6, 0.4, 1.2),
          new THREE.Vector3(2.4, 0.7, 0.8),
          new THREE.Vector3(3.2, 0.2, 0),
          new THREE.Vector3(2.8, -0.7, -0.9),
          new THREE.Vector3(3.2, 0.6, 0.8),
        ]);
      case 'mars-transfer':
        return new THREE.CatmullRomCurve3([
          new THREE.Vector3(-4.6, 0, -1.2),
          new THREE.Vector3(-1.8, 0.3, 2.8),
          new THREE.Vector3(2.1, 0.2, 2.9),
          new THREE.Vector3(4.7, 0, 0.4),
        ]);
      case 'solar-close':
        return new THREE.CatmullRomCurve3([
          new THREE.Vector3(4.8, 0, 0),
          new THREE.Vector3(1.5, 0.4, 3.2),
          new THREE.Vector3(-1.2, 0.1, 1.0),
          new THREE.Vector3(-1.3, -0.1, -1.0),
          new THREE.Vector3(2.0, -0.4, -2.8),
          new THREE.Vector3(4.8, 0, 0),
        ]);
      case 'grand-tour':
        return new THREE.CatmullRomCurve3([
          new THREE.Vector3(-5.0, 0, 0.8),
          new THREE.Vector3(-2.8, 0.2, -1.6),
          new THREE.Vector3(0.2, -0.1, -1.8),
          new THREE.Vector3(2.8, 0.4, 0.8),
          new THREE.Vector3(5.6, 1.0, 3.2),
        ]);
      default:
        return new THREE.CatmullRomCurve3([
          new THREE.Vector3(2.6, 0, 0),
          new THREE.Vector3(0, 0.9, 2.5),
          new THREE.Vector3(-2.6, 0, 0),
          new THREE.Vector3(0, -0.9, -2.5),
          new THREE.Vector3(2.6, 0, 0),
        ]);
    }
  }, [mission.trajectoryType]);

  const points = useMemo(() => curve.getPoints(96).map((p) => [p.x, p.y, p.z] as [number, number, number]), [curve]);

  useFrame((_, delta) => {
    tRef.current = (tRef.current + delta * 0.16) % 1;
    const p = curve.getPoint(tRef.current);
    if (probeRef.current) {
      probeRef.current.position.copy(p);
    }
  });

  const nodes: Array<{ pos: [number, number, number]; r: number; color: string; label: string }> =
    mission.trajectoryType === 'lunar-transfer'
      ? [
          { pos: [-4.2, 0, 0], r: 0.72, color: '#3b82f6', label: 'Earth' },
          { pos: [4.2, 0, 0], r: 0.34, color: '#cbd5e1', label: 'Moon' },
        ]
      : mission.trajectoryType === 'mars-transfer'
        ? [
            { pos: [-4.6, 0, -1.2], r: 0.65, color: '#3b82f6', label: 'Earth' },
            { pos: [4.7, 0, 0.4], r: 0.5, color: '#e06d44', label: 'Mars' },
          ]
        : mission.trajectoryType === 'lagrange-l1'
          ? [
              { pos: [-4.8, 0, 0], r: 1.05, color: '#fbbf24', label: 'Sun' },
              { pos: [-1.5, 0, 0], r: 0.12, color: '#facc15', label: 'L1 Halo' },
              { pos: [1.8, 0, 0], r: 0.62, color: '#3b82f6', label: 'Earth' },
            ]
          : mission.trajectoryType === 'lagrange-l2'
            ? [
                { pos: [-4.6, 0, 0], r: 1.05, color: '#fbbf24', label: 'Sun' },
                { pos: [-1.2, 0, 0], r: 0.62, color: '#3b82f6', label: 'Earth' },
                { pos: [3.1, 0, 0], r: 0.14, color: '#fbbf24', label: 'L2 Halo' },
              ]
            : mission.trajectoryType === 'solar-close'
              ? [
                  { pos: [0, 0, 0], r: 0.92, color: '#fbbf24', label: 'Sun' },
                  { pos: [4.8, 0, 0], r: 0.45, color: '#3b82f6', label: 'Earth Orbit' },
                ]
              : mission.trajectoryType === 'grand-tour'
                ? [
                    { pos: [-5.0, 0, 0.8], r: 0.42, color: '#3b82f6', label: 'Earth' },
                    { pos: [-2.8, 0.2, -1.6], r: 0.65, color: '#d9b27c', label: 'Jupiter' },
                    { pos: [0.2, -0.1, -1.8], r: 0.52, color: '#fde68a', label: 'Saturn' },
                    { pos: [2.8, 0.4, 0.8], r: 0.35, color: '#67e8f9', label: 'Uranus / Neptune' },
                    { pos: [5.6, 1.0, 3.2], r: 0.12, color: '#38bdf8', label: 'Interstellar' },
                  ]
                : [{ pos: [0, 0, 0], r: 1.15, color: '#3b82f6', label: 'Earth (LEO)' }];

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 10, 10]} intensity={1.5} />
      <Starfield radius={90} countMultiplier={0.4} drift={false} />

      <Line points={points} color={mission.color} lineWidth={2} />

      {nodes.map((n) => (
        <group key={n.label} position={n.pos}>
          <mesh>
            <sphereGeometry args={[n.r, 24, 24]} />
            <meshStandardMaterial color={n.color} emissive={n.color} emissiveIntensity={n.label === 'Sun' ? 1.4 : 0.25} />
          </mesh>
          <Html position={[0, n.r + 0.42, 0]} center style={{ pointerEvents: 'none' }}>
            <span className="whitespace-nowrap rounded border border-sky-400/25 bg-[#040a14]/80 px-1.5 py-0.5 font-mono text-[9px] text-slate-200">
              {n.label}
            </span>
          </Html>
        </group>
      ))}

      <mesh ref={probeRef}>
        <octahedronGeometry args={[0.18, 0]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      <OrbitControls enableDamping autoRotate autoRotateSpeed={0.4} />
    </>
  );
}
