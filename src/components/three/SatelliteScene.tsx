import React, { useMemo, useRef } from 'react';
import { Vector3 } from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Starfield } from '@/components/three/Starfield';
import { PlanetMesh, type LightingMode } from '@/components/three/PlanetMesh';
import { getBodyById } from '@/data/planets';
import type { SatellitePosition, SatelliteRecord } from '@/types/satellite';
import { SCENE_EARTH_RADIUS, generateSatelliteTrack } from '@/lib/satellitePropagation';
import { useSettingsStore } from '@/store/useSettingsStore';

const CATEGORY_COLOR: Record<SatelliteRecord['category'], string> = {
  station: '#facc15',
  telescope: '#a78bfa',
  starlink: '#38bdf8',
  gps: '#34d399',
  weather: '#fb923c',
};

interface SatelliteSceneProps {
  satellites: SatelliteRecord[];
  positions: SatellitePosition[];
  selectedId: string;
  showOrbits: boolean;
  showGroundTrack: boolean;
  trackSelected: boolean;
  epochDate: Date;
  lightingMode?: LightingMode;
  onSelect: (id: string) => void;
}

export function SatelliteScene({
  satellites,
  positions,
  selectedId,
  showOrbits,
  showGroundTrack,
  trackSelected,
  epochDate,
  lightingMode = 'daylight',
  onSelect,
}: SatelliteSceneProps) {
  const earth = getBodyById('earth');
  const trackingTarget = useMemo(() => new Vector3(), []);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const cameraSensitivity = useSettingsStore((s) => s.cameraSensitivity);

  const selectedSat = satellites.find((s) => s.id === selectedId);
  const selectedTrack = useMemo(() => {
    if (!selectedSat || (!showOrbits && !showGroundTrack)) return { orbit: [], ground: [] };
    return generateSatelliteTrack(selectedSat, epochDate, 108);
  }, [selectedSat, showOrbits, showGroundTrack, Math.floor(epochDate.getTime() / 600000)]);

  useFrame((_, delta) => {
    if (trackSelected && controlsRef.current) {
      const pos = positions.find((p) => p.id === selectedId);
      if (pos && !pos.error) {
        controlsRef.current.target.lerp(trackingTarget.set(pos.x, pos.y, pos.z), Math.min(1, delta * 3));
        controlsRef.current.update();
      }
    } else if (controlsRef.current) {
      controlsRef.current.target.lerp(trackingTarget.set(0, 0, 0), Math.min(1, delta * 2.5));
    }
  });

  return (
    <>
      <ambientLight intensity={lightingMode === 'night' ? 0.22 : lightingMode === 'daylight' ? 0.72 : 0.18} color="#b8d4ff" />
      <directionalLight position={[12, 6, 10]} intensity={lightingMode === 'night' ? 0.45 : 2.35} color="#fff6e8" />
      <directionalLight position={[-10, -4, -10]} intensity={lightingMode === 'daylight' ? 0.55 : 0.28} color="#3b82f6" />

      <Starfield radius={180} countMultiplier={0.9} drift={false} />

      <PlanetMesh
        body={earth}
        radius={SCENE_EARTH_RADIUS}
        earthFixed
        sunPosition={[12, 6, 10]}
        lightingMode={lightingMode}
      />

      {showOrbits && selectedTrack.orbit.length > 1 && (
        <Line
          points={selectedTrack.orbit}
          color={selectedSat ? CATEGORY_COLOR[selectedSat.category] : '#38bdf8'}
          lineWidth={1.6}
          transparent
          opacity={0.78}
        />
      )}

      {showGroundTrack && selectedTrack.ground.length > 1 && (
        <Line
          points={selectedTrack.ground}
          color="#22d3ee"
          lineWidth={1.1}
          dashed
          dashSize={0.14}
          gapSize={0.08}
          transparent
          opacity={0.65}
        />
      )}

      {positions.filter((pos) => !pos.error).map((pos) => {
        const selected = pos.id === selectedId;
        const color = CATEGORY_COLOR[pos.category] || '#38bdf8';
        return (
          <group key={pos.id} position={[pos.x, pos.y, pos.z]}>
            <mesh onClick={() => onSelect(pos.id)}>
              <sphereGeometry args={[selected ? 0.11 : 0.068, 16, 16]} />
              <meshBasicMaterial color={color} />
            </mesh>
            {selected && (
              <>
                <mesh>
                  <sphereGeometry args={[0.17, 16, 16]} />
                  <meshBasicMaterial color={color} transparent opacity={0.28} wireframe />
                </mesh>
                <Html position={[0, 0.24, 0]} center style={{ pointerEvents: 'none' }}>
                  <div className="whitespace-nowrap rounded border border-sky-400/50 bg-[#040a14]/88 px-2 py-0.5 font-mono text-[10px] text-slate-100">
                    {pos.name}
                  </div>
                </Html>
              </>
            )}
          </group>
        );
      })}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.65 * cameraSensitivity}
        zoomSpeed={0.9 * cameraSensitivity}
        minDistance={3.0}
        maxDistance={22}
      />
    </>
  );
}
