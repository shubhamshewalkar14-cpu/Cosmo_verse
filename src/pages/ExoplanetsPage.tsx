import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { Starfield } from '@/components/three/Starfield';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ExoplanetSystem {
  id: string;
  name: string;
  starType: string;
  distanceLy: number;
  starColor: string;
  starRadius: number;
  hzInner: number;
  hzOuter: number;
  description: string;
  planets: Array<{
    name: string;
    orbitR: number;
    radius: number;
    speed: number;
    color: string;
    radiusEarth: number;
    periodDays: number;
    inHabitableZone: boolean;
  }>;
  source: string;
}

const EXOPLANET_SYSTEMS: ExoplanetSystem[] = [
  {
    id: 'trappist-1',
    name: 'TRAPPIST-1',
    starType: 'M8V Ultra-Cool Dwarf',
    distanceLy: 40.7,
    starColor: '#ff7043',
    starRadius: 0.9,
    hzInner: 3.1,
    hzOuter: 4.9,
    description: 'Compact system of seven temperate Earth-sized rocky worlds orbiting a cool red dwarf, with three residing inside the classical habitable zone.',
    planets: [
      { name: 'b', orbitR: 1.8, radius: 0.22, speed: 1.6, color: '#9ca3af', radiusEarth: 1.12, periodDays: 1.51, inHabitableZone: false },
      { name: 'c', orbitR: 2.4, radius: 0.21, speed: 1.15, color: '#d4a373', radiusEarth: 1.1, periodDays: 2.42, inHabitableZone: false },
      { name: 'd', orbitR: 3.0, radius: 0.18, speed: 0.85, color: '#7dd3fc', radiusEarth: 0.79, periodDays: 4.05, inHabitableZone: false },
      { name: 'e', orbitR: 3.7, radius: 0.2, speed: 0.62, color: '#38bdf8', radiusEarth: 0.92, periodDays: 6.1, inHabitableZone: true },
      { name: 'f', orbitR: 4.4, radius: 0.22, speed: 0.45, color: '#60a5fa', radiusEarth: 1.05, periodDays: 9.21, inHabitableZone: true },
      { name: 'g', orbitR: 5.1, radius: 0.23, speed: 0.34, color: '#818cf8', radiusEarth: 1.13, periodDays: 12.35, inHabitableZone: true },
    ],
    source: 'NASA Exoplanet Archive (Caltech/IPAC)',
  },
  {
    id: 'proxima',
    name: 'Proxima Centauri',
    starType: 'M5.5Ve Red Dwarf',
    distanceLy: 4.24,
    starColor: '#ff5722',
    starRadius: 0.95,
    hzInner: 2.8,
    hzOuter: 4.2,
    description: 'The closest known star to our Sun, hosting Proxima b—a terrestrial-mass exoplanet inside its liquid-water habitable zone.',
    planets: [
      { name: 'd', orbitR: 1.9, radius: 0.16, speed: 1.4, color: '#cbd5e1', radiusEarth: 0.81, periodDays: 5.12, inHabitableZone: false },
      { name: 'b', orbitR: 3.5, radius: 0.24, speed: 0.68, color: '#38bdf8', radiusEarth: 1.03, periodDays: 11.19, inHabitableZone: true },
    ],
    source: 'ESO / NASA Exoplanet Archive',
  },
  {
    id: 'kepler-186',
    name: 'Kepler-186',
    starType: 'M1V Red Dwarf',
    distanceLy: 582,
    starColor: '#ff944d',
    starRadius: 1.08,
    hzInner: 4.2,
    hzOuter: 5.7,
    description: 'Historic home to Kepler-186f—the first validated Earth-sized planet discovered orbiting within the habitable zone of another star.',
    planets: [
      { name: 'b', orbitR: 1.9, radius: 0.2, speed: 1.4, color: '#d4a373', radiusEarth: 1.07, periodDays: 3.89, inHabitableZone: false },
      { name: 'c', orbitR: 2.6, radius: 0.23, speed: 0.9, color: '#fbbf24', radiusEarth: 1.25, periodDays: 7.27, inHabitableZone: false },
      { name: 'd', orbitR: 3.3, radius: 0.25, speed: 0.62, color: '#f97316', radiusEarth: 1.4, periodDays: 13.34, inHabitableZone: false },
      { name: 'f', orbitR: 5.0, radius: 0.22, speed: 0.28, color: '#34d399', radiusEarth: 1.17, periodDays: 129.9, inHabitableZone: true },
    ],
    source: 'NASA Kepler Mission / Exoplanet Archive',
  },
  {
    id: 'toi-700',
    name: 'TOI-700',
    starType: 'M2V Red Dwarf',
    distanceLy: 101.4,
    starColor: '#ffa260',
    starRadius: 1.02,
    hzInner: 3.7,
    hzOuter: 5.6,
    description: 'Multi-planet system monitored by NASA’s TESS mission, containing two Earth-sized habitable-zone candidates (TOI-700 d and e).',
    planets: [
      { name: 'b', orbitR: 2.0, radius: 0.19, speed: 1.2, color: '#94a3b8', radiusEarth: 0.91, periodDays: 9.98, inHabitableZone: false },
      { name: 'c', orbitR: 2.9, radius: 0.3, speed: 0.82, color: '#c084fc', radiusEarth: 2.6, periodDays: 16.05, inHabitableZone: false },
      { name: 'e', orbitR: 4.1, radius: 0.2, speed: 0.5, color: '#38bdf8', radiusEarth: 0.95, periodDays: 27.81, inHabitableZone: true },
      { name: 'd', orbitR: 5.0, radius: 0.22, speed: 0.36, color: '#34d399', radiusEarth: 1.07, periodDays: 37.42, inHabitableZone: true },
    ],
    source: 'NASA TESS / JPL (2023–2024)',
  },
];

function ExoplanetScene({ system }: { system: ExoplanetSystem }) {
  const planetRefs = useRef<Array<THREE.Group | null>>([]);
  const tRef = useRef(0);

  useFrame((_, delta) => {
    tRef.current += delta;
    system.planets.forEach((p, idx) => {
      const ref = planetRefs.current[idx];
      if (!ref) return;
      const a = tRef.current * p.speed * 0.45 + idx * 1.4;
      ref.position.set(Math.cos(a) * p.orbitR, 0, Math.sin(a) * p.orbitR);
    });
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <pointLight intensity={3.2} color={system.starColor} />
      <Starfield radius={120} countMultiplier={0.5} drift={false} />

      {/* Host Star */}
      <mesh>
        <sphereGeometry args={[system.starRadius, 36, 36]} />
        <meshBasicMaterial color={system.starColor} />
      </mesh>

      {/* Habitable Zone Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[system.hzInner, system.hzOuter, 96]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>

      {system.planets.map((p, idx) => (
        <group key={p.name}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[p.orbitR - 0.015, p.orbitR + 0.015, 96]} />
            <meshBasicMaterial color={p.inHabitableZone ? '#34d399' : '#38bdf8'} transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
          <group ref={(el) => { planetRefs.current[idx] = el; }}>
            <mesh>
              <sphereGeometry args={[p.radius, 24, 24]} />
              <meshStandardMaterial color={p.color} roughness={0.65} />
            </mesh>
            <Html position={[0, p.radius + 0.32, 0]} center style={{ pointerEvents: 'none' }}>
              <span className="rounded bg-[#040a14]/85 px-1.5 py-0.5 font-mono text-[9px] text-slate-200 border border-sky-400/25">
                {system.name} {p.name}
              </span>
            </Html>
          </group>
        </group>
      ))}

      <OrbitControls enableDamping minDistance={4} maxDistance={20} />
    </>
  );
}

export default function ExoplanetsPage() {
  const [selectedId, setSelectedId] = useState(EXOPLANET_SYSTEMS[0].id);
  const system = useMemo(() => EXOPLANET_SYSTEMS.find((s) => s.id === selectedId) || EXOPLANET_SYSTEMS[0], [selectedId]);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Exoplanet Explorer"
        subtitle="Verified multi-planet systems with schematic habitable-zone bands (green ring indicates temperate liquid-water estimate)."
        provenance="HISTORICAL"
        source="NASA Exoplanet Archive (Caltech/IPAC) · TESS · Kepler · ESO"
      />

      <div className="flex flex-wrap gap-2">
        {EXOPLANET_SYSTEMS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelectedId(s.id)}
            className={`rounded-md px-3 py-1.5 font-mono text-xs border transition-colors ${
              selectedId === s.id ? 'border-emerald-400 bg-emerald-500/20 text-white' : 'border-sky-400/15 bg-slate-900/50 text-slate-300'
            }`}
          >
            {s.name} ({s.distanceLy} ly)
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7 overflow-hidden">
          <div className="h-[420px] w-full bg-[#02040a]">
            <SpaceCanvas cameraPosition={[0, 7.5, 9.5]} fov={44} bloomThreshold={0.7}>
              <ExoplanetScene system={system} />
            </SpaceCanvas>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-xl">{system.name}</CardTitle>
            <p className="font-mono text-xs text-amber-200">{system.starType} · {system.distanceLy} light-years</p>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <p className="text-slate-300 leading-relaxed">{system.description}</p>
            <div className="space-y-2">
              {system.planets.map((p) => (
                <div key={p.name} className="flex items-center justify-between rounded-md border border-sky-400/12 bg-slate-900/50 px-3 py-2">
                  <div>
                    <span className="font-semibold text-white">{system.name} {p.name}</span>
                    {p.inHabitableZone && <Badge variant="live" className="ml-2 text-[9px]">Habitable Zone</Badge>}
                    <div className="font-mono text-[10px] text-slate-400">Period: {p.periodDays} days</div>
                  </div>
                  <div className="font-mono text-[11px] text-sky-300">{p.radiusEarth}× R⊕</div>
                </div>
              ))}
            </div>
            <div className="font-mono text-[10px] text-slate-500">
              Note: Orbital distances are scaled for legibility. Source: {system.source}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
