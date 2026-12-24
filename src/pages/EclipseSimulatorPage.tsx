import React, { useMemo, useState } from 'react';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { Starfield } from '@/components/three/Starfield';
import { PlanetMesh } from '@/components/three/PlanetMesh';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/controls';
import { getBodyById } from '@/data/planets';
import { loadCachedTexture } from '@/lib/realTextures';

export default function EclipseSimulatorPage() {
  const [mode, setMode] = useState<'solar' | 'lunar'>('solar');
  const [moonAngleDeg, setMoonAngleDeg] = useState(0); // 0 = aligned
  const earth = getBodyById('earth');
  const moonMap = useMemo(() => loadCachedTexture('/textures/2k_moon.jpg', true), []);

  const angleRad = (moonAngleDeg * Math.PI) / 180;
  const orbitR = 4.2;
  const sunX = -10.5;
  const earthX = 1.6;
  const baseAngle = mode === 'solar' ? Math.PI : 0; // Moon between Sun & Earth for solar; behind Earth for lunar
  const moonX = earthX + Math.cos(baseAngle + angleRad) * orbitR;
  const moonZ = Math.sin(baseAngle + angleRad) * orbitR;
  const alignmentFactor = Math.max(0, 1 - Math.abs(moonAngleDeg) / 18);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Eclipse Simulator"
        subtitle="Explore Sun–Earth–Moon alignments, umbra/penumbra shadow geometry, and the difference between solar and lunar eclipses."
        provenance="SIMULATED"
        source="NASA GSFC Eclipse Geometry Reference (Educational Scale)"
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setMode('solar');
            setMoonAngleDeg(0);
          }}
          className={`rounded-md px-3.5 py-1.5 font-mono text-xs border ${mode === 'solar' ? 'border-amber-400 bg-amber-500/20 text-amber-100' : 'border-sky-400/15 bg-slate-900/50 text-slate-300'}`}
        >
          Solar Eclipse (New Moon)
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('lunar');
            setMoonAngleDeg(0);
          }}
          className={`rounded-md px-3.5 py-1.5 font-mono text-xs border ${mode === 'lunar' ? 'border-rose-400 bg-rose-500/20 text-rose-100' : 'border-sky-400/15 bg-slate-900/50 text-slate-300'}`}
        >
          Lunar Eclipse (Full Moon)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8 overflow-hidden">
          <div className="h-[420px] w-full bg-[#02040a]">
            <SpaceCanvas cameraPosition={[0, 7.5, 13.5]} fov={44} bloomThreshold={0.7}>
              <ambientLight intensity={0.18} />
              <pointLight position={[sunX, 0, 0]} intensity={4.0} color="#fff3d6" />
              <Starfield radius={120} countMultiplier={0.5} drift={false} />

              {/* Sun */}
              <group position={[sunX, 0, 0]}>
                <mesh>
                  <sphereGeometry args={[2.1, 36, 36]} />
                  <meshBasicMaterial color="#ffb74d" />
                </mesh>
                <Html position={[0, 2.6, 0]} center style={{ pointerEvents: 'none' }}>
                  <span className="rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-amber-200 border border-amber-400/30">Sun</span>
                </Html>
              </group>

              {/* Earth */}
              <group position={[earthX, 0, 0]}>
                <PlanetMesh body={earth} radius={1.25} rotationSpeed={0.3} sunPosition={[sunX, 0, 0]} />
                <Html position={[0, 1.85, 0]} center style={{ pointerEvents: 'none' }}>
                  <span className="rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-sky-200 border border-sky-400/30">Earth</span>
                </Html>
                {/* Moon orbit path */}
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[orbitR - 0.02, orbitR + 0.02, 96]} />
                  <meshBasicMaterial color="#94a3b8" transparent opacity={0.28} side={THREE.DoubleSide} />
                </mesh>
              </group>

              {/* Moon */}
              <group position={[moonX, 0, moonZ]}>
                <mesh>
                  <sphereGeometry args={[0.42, 32, 32]} />
                  <meshStandardMaterial
                    map={moonMap}
                    color={mode === 'lunar' && alignmentFactor > 0.45 ? '#e06655' : '#ffffff'}
                    roughness={0.94}
                  />
                </mesh>
                <Html position={[0, 0.85, 0]} center style={{ pointerEvents: 'none' }}>
                  <span className="rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-200 border border-slate-500/40">Moon</span>
                </Html>
              </group>

              {/* Umbra Shadow Cone */}
              {mode === 'solar' ? (
                <mesh position={[moonX + 2.1, 0, moonZ]} rotation={[0, 0, Math.PI / 2]}>
                  <coneGeometry args={[0.45, 4.2, 24, 1, true]} />
                  <meshBasicMaterial color="#020617" transparent opacity={0.62} side={THREE.DoubleSide} />
                </mesh>
              ) : (
                <mesh position={[earthX + 2.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <coneGeometry args={[1.25, 5.8, 24, 1, true]} />
                  <meshBasicMaterial color="#1e1b4b" transparent opacity={0.48} side={THREE.DoubleSide} />
                </mesh>
              )}

              <OrbitControls enableDamping minDistance={5} maxDistance={26} />
            </SpaceCanvas>
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>{mode === 'solar' ? 'Solar Eclipse Geometry' : 'Lunar Eclipse Geometry'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-mono text-[11px] mb-1.5">
                <span className="text-slate-400">Orbital Offset</span>
                <span className="text-sky-300">{moonAngleDeg.toFixed(0)}°</span>
              </div>
              <Slider label="Moon alignment angle" min={-35} max={35} step={1} value={moonAngleDeg} onChange={setMoonAngleDeg} />
            </div>

            <div className="rounded-md bg-slate-900/75 border border-sky-400/15 p-3 font-mono">
              <div className="text-[10px] text-slate-500 uppercase">Eclipse Alignment</div>
              <div className={`text-sm font-semibold mt-0.5 ${alignmentFactor > 0.6 ? 'text-amber-300' : alignmentFactor > 0.2 ? 'text-sky-300' : 'text-slate-400'}`}>
                {alignmentFactor > 0.6 ? 'Totality / Peak Alignment' : alignmentFactor > 0.2 ? 'Partial / Penumbral' : 'No Eclipse (Misaligned)'}
              </div>
            </div>

            <p className="text-slate-300 leading-relaxed">
              {mode === 'solar'
                ? 'During a solar eclipse, the Moon passes directly between Earth and the Sun, casting a narrow dark umbra (total eclipse) and wider penumbra (partial eclipse) across Earth’s daytime surface.'
                : 'During a lunar eclipse, Earth blocks direct sunlight from reaching the Full Moon. Red wavelengths refracted through Earth’s atmosphere gently bathe the Moon in coppery light.'}
            </p>
            <p className="text-[11px] text-slate-400">
              Because the Moon’s orbit is tilted ~5.1° relative to Earth’s orbital plane, eclipses only occur when syzygy aligns near a lunar node.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
