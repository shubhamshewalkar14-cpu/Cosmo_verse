import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { Starfield } from '@/components/three/Starfield';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/controls';
import { Badge } from '@/components/ui/badge';

interface Stage {
  name: string;
  color: string;
  radius: number;
  summary: string;
  duration: string;
}

function getEvolutionPath(massSolar: number): Stage[] {
  const highMass = massSolar >= 8;
  const veryHigh = massSolar >= 20;
  return [
    { name: 'Molecular Nebula', color: '#8b5cf6', radius: 2.3, summary: 'Cold cloud of hydrogen, helium, and cosmic dust beginning gravitational collapse.', duration: '~10⁵–10⁶ yr' },
    { name: 'Protostar', color: '#fb923c', radius: 1.5, summary: 'Contracting dense core heated by gravitational potential energy before core fusion ignites.', duration: '~10⁵–10⁷ yr' },
    {
      name: 'Main Sequence Star',
      color: massSolar > 5 ? '#93c5fd' : massSolar > 1.5 ? '#f8fafc' : massSolar > 0.7 ? '#fde68a' : '#fdba74',
      radius: 1.25 + Math.min(0.7, massSolar * 0.03),
      summary: 'Stable hydrogen-to-helium core fusion balancing inward gravity with outward radiation pressure.',
      duration: massSolar >= 15 ? '~10 Myr' : massSolar >= 5 ? '~100 Myr' : massSolar >= 1 ? '~10 Gyr' : '>50 Gyr',
    },
    {
      name: highMass ? 'Red Supergiant' : 'Red Giant',
      color: '#ef4444',
      radius: highMass ? 2.45 : 2.05,
      summary: 'Core hydrogen exhausted; outer envelope expands dramatically and cools while heavier shells fuse.',
      duration: highMass ? '~10⁵ yr' : '~1 Gyr',
    },
    highMass
      ? { name: 'Core-Collapse Supernova', color: '#facc15', radius: 2.6, summary: 'Iron core collapses catastrophically, rebounding in a luminous explosion forging heavy elements.', duration: 'Seconds → Months' }
      : { name: 'Planetary Nebula', color: '#22d3ee', radius: 2.25, summary: 'Outer atmospheric layers gently drift outward, ionized by the exposed hot core.', duration: '~10⁴ yr' },
    veryHigh
      ? { name: 'Black Hole', color: '#111827', radius: 1.1, summary: 'Remnant core exceeds the Tolman–Oppenheimer–Volkoff limit and collapses behind an event horizon.', duration: 'Persistent' }
      : highMass
        ? { name: 'Neutron Star', color: '#38bdf8', radius: 0.65, summary: 'Ultra-dense remnant supported by neutron degeneracy pressure (~10–12 km radius).', duration: 'Persistent' }
        : { name: 'White Dwarf', color: '#e2e8f0', radius: 0.72, summary: 'Earth-sized carbon/oxygen core supported by electron degeneracy pressure, slowly cooling.', duration: 'Trillions of yr' },
  ];
}

export default function StellarEvolutionPage() {
  const [mass, setMass] = useState(1.0);
  const [stageIdx, setStageIdx] = useState(2);

  const stages = useMemo(() => getEvolutionPath(mass), [mass]);
  const current = stages[Math.min(stageIdx, stages.length - 1)];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Stellar Evolution Simulator"
        subtitle="Adjust initial stellar mass to explore educational life cycles from molecular clouds to white dwarfs, neutron stars, and black holes."
        provenance="SIMULATED"
        source="NASA Imagine the Universe · Stellar Astrophysics Reference"
      />

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex-1 min-w-[240px]">
            <div className="flex justify-between font-mono text-xs mb-1.5">
              <span className="text-slate-300">Initial Stellar Mass</span>
              <span className="text-amber-200">{mass.toFixed(1)} M☉ ({mass >= 20 ? 'Black Hole Path' : mass >= 8 ? 'Neutron Star Path' : 'White Dwarf Path'})</span>
            </div>
            <Slider label="Initial stellar mass" min={0.4} max={35} step={0.2} value={mass} onChange={setMass} />
          </div>
          <Badge variant="default">Educational Lifecycle Model</Badge>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6 overflow-hidden">
          <div className="h-[360px] w-full bg-[#02040a]">
            <SpaceCanvas cameraPosition={[0, 1.5, 6.8]} fov={42} bloomThreshold={0.5}>
              <ambientLight intensity={0.25} />
              <pointLight intensity={2.5} color={current.color} />
              <Starfield radius={100} countMultiplier={0.5} drift={false} />
              <mesh>
                <sphereGeometry args={[current.radius, 48, 48]} />
                <meshStandardMaterial
                  color={current.color}
                  emissive={current.name === 'Black Hole' ? '#000000' : current.color}
                  emissiveIntensity={current.name === 'Black Hole' ? 0 : current.name.includes('Nebula') ? 0.55 : 1.15}
                  transparent={current.name.includes('Nebula')}
                  opacity={current.name.includes('Nebula') ? 0.52 : 1}
                />
              </mesh>
              {current.name === 'Black Hole' && (
                <mesh rotation={[Math.PI / 2 - 0.15, 0, 0]}>
                  <ringGeometry args={[1.38, 2.2, 64]} />
                  <meshBasicMaterial color="#f59e0b" transparent opacity={0.75} side={THREE.DoubleSide} />
                </mesh>
              )}
              <OrbitControls enablePan={false} minDistance={3.2} maxDistance={14} />
            </SpaceCanvas>
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-xl">{current.name}</CardTitle>
            <p className="font-mono text-xs text-sky-300">Typical timescale: {current.duration}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-300 leading-relaxed">{current.summary}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {stages.map((st, idx) => (
                <button
                  key={st.name}
                  type="button"
                  onClick={() => setStageIdx(idx)}
                  className={`rounded-md border p-2.5 text-left transition-colors ${
                    stageIdx === idx ? 'border-sky-400 bg-sky-500/20 text-white' : 'border-sky-400/12 bg-slate-900/50 text-slate-300 hover:border-sky-400/35'
                  }`}
                >
                  <div className="font-mono text-[9px] text-sky-300">STAGE 0{idx + 1}</div>
                  <div className="text-xs font-semibold mt-0.5">{st.name}</div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
