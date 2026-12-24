import React, { useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls, Line, Html, Grid } from '@react-three/drei';
import type { SimBody } from '@/types/physics';
import { computeAccelerations } from '@/lib/physicsEngine';
import { Starfield } from '@/components/three/Starfield';
import { useSettingsStore } from '@/store/useSettingsStore';

interface GravitySceneProps {
  bodies: SimBody[];
  G: number;
  softening: number;
  selectedId: string | null;
  showTrails: boolean;
  showVelocityVectors: boolean;
  showGravityVectors: boolean;
  showLabels: boolean;
  onSelect: (id: string) => void;
}

export function GravityScene({
  bodies,
  G,
  softening,
  selectedId,
  showTrails,
  showVelocityVectors,
  showGravityVectors,
  showLabels,
  onSelect,
}: GravitySceneProps) {
  const cameraSensitivity = useSettingsStore((s) => s.cameraSensitivity);
  const accelerations = useMemo(
    () => (showGravityVectors ? computeAccelerations(bodies, G, softening) : []),
    [bodies, G, softening, showGravityVectors]
  );

  return (
    <>
      <ambientLight intensity={0.32} color="#b8d0ff" />
      <directionalLight position={[18, 24, 16]} intensity={1.8} color="#fff5e6" />
      <Starfield radius={220} countMultiplier={0.9} drift={false} />

      <Grid
        position={[0, -0.05, 0]}
        args={[80, 80]}
        cellSize={2}
        sectionSize={10}
        cellColor="#1e3a5f"
        sectionColor="#38bdf8"
        cellThickness={0.35}
        sectionThickness={0.65}
        fadeDistance={75}
        infiniteGrid
      />

      {bodies.map((b, idx) => {
        const selected = b.id === selectedId;
        const trailPts: Array<[number, number, number]> = b.trail.map((p) => [p.x, p.y, p.z]);
        const velEnd: [number, number, number] = [
          b.position.x + b.velocity.x * 0.7,
          b.position.y + b.velocity.y * 0.7,
          b.position.z + b.velocity.z * 0.7,
        ];
        const acc = accelerations[idx];
        const accMag = acc ? Math.hypot(acc.x, acc.y, acc.z) : 0;
        const accScale = accMag > 1e-4 ? Math.min(4.2, Math.log10(1 + accMag) * 2.2) / accMag : 0;
        const gravEnd: [number, number, number] = acc
          ? [b.position.x + acc.x * accScale, b.position.y + acc.y * accScale, b.position.z + acc.z * accScale]
          : [b.position.x, b.position.y, b.position.z];

        return (
          <group key={b.id}>
            {showTrails && trailPts.length > 1 && (
              <Line
                points={trailPts}
                color={b.color}
                lineWidth={selected ? 2.0 : 1.1}
                transparent
                opacity={selected ? 0.9 : 0.48}
              />
            )}

            {showVelocityVectors && (
              <Line
                points={[[b.position.x, b.position.y, b.position.z], velEnd]}
                color="#22d3ee"
                lineWidth={1.6}
              />
            )}

            {showGravityVectors && acc && accMag > 1e-4 && (
              <Line
                points={[[b.position.x, b.position.y, b.position.z], gravEnd]}
                color="#f43f5e"
                lineWidth={1.6}
              />
            )}

            <group position={[b.position.x, b.position.y, b.position.z]}>
              <mesh onClick={() => onSelect(b.id)}>
                <sphereGeometry args={[b.radius, 32, 32]} />
                <meshStandardMaterial
                  color={b.color}
                  emissive={b.emissive ? b.color : '#000000'}
                  emissiveIntensity={b.emissive ? 1.4 : 0}
                  roughness={b.emissive ? 0.3 : 0.65}
                />
              </mesh>
              {b.emissive && <pointLight intensity={1.8} distance={45} color={b.color} />}
              {selected && (
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[b.radius * 1.32, b.radius * 1.45, 36]} />
                  <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} />
                </mesh>
              )}
              {showLabels && (
                <Html position={[0, b.radius + 0.55, 0]} center style={{ pointerEvents: 'none' }}>
                  <div className="whitespace-nowrap rounded border border-sky-400/30 bg-[#040a14]/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                    {b.name}
                  </div>
                </Html>
              )}
            </group>
          </group>
        );
      })}

      <OrbitControls
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.65 * cameraSensitivity}
        zoomSpeed={0.9 * cameraSensitivity}
        minDistance={3}
        maxDistance={120}
      />
    </>
  );
}
