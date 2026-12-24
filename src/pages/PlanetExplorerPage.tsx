import React, { Suspense, lazy, useRef, useMemo, useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { OrbitControls } from '@react-three/drei';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, Cell } from 'recharts';
import { Bookmark, Scale, ArrowLeftRight, Sparkles, Sun, Moon, Eclipse, Map as MapIcon, Globe } from 'lucide-react';
import { LoadingScreen } from '@/components/layout/LoadingScreen';

const EarthMapExplorer = lazy(() => import('@/components/earth/EarthMapExplorer'));
import { WebGLBoundary } from '@/components/three/WebGLBoundary';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { PlanetMesh, type LightingMode } from '@/components/three/PlanetMesh';
import { SunMesh } from '@/components/three/SunMesh';
import { Starfield } from '@/components/three/Starfield';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/controls';
import { SOLAR_SYSTEM_DATA, PLANETS_ONLY, getBodyById } from '@/data/planets';
import { calculateBodyWeight } from '@/lib/orbitalMath';
import {
  formatDistanceKm,
  formatMassRelativeToEarth,
  formatOrbitalPeriod,
  formatRotationPeriod,
  formatTemperature,
} from '@/lib/utils';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useExplorerStore } from '@/store/useExplorerStore';
import { useProgressStore } from '@/store/useProgressStore';

export default function PlanetExplorerPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const bodyParam = params.get('body') || 'earth';
  const earthViewMode = bodyParam === 'earth' && params.get('mode') === 'map' ? 'map' : 'planet';
  const controls = useRef<OrbitControlsImpl>(null);
  const planetCamera = useRef<[number, number, number]>([0, 1.3, 6.2]);
  const [compareId, setCompareId] = useState('mars');
  const [earthWeight, setEarthWeight] = useState(70);
  const [lightingMode, setLightingMode] = useState<LightingMode>('daylight');

  const unitSystem = useSettingsStore((s) => s.unitSystem);
  const setSelectedBodyId = useExplorerStore((s) => s.setSelectedBodyId);
  const toggleSavedObject = useExplorerStore((s) => s.toggleSavedObject);
  const recordDiscovery = useProgressStore((s) => s.recordDiscovery);

  const body = getBodyById(bodyParam);
  const compareBody = getBodyById(compareId);
  const isSaved = useExplorerStore((s) => s.isSaved(body.id));

  useEffect(() => {
    setSelectedBodyId(body.id, body.name, body.type === 'star' ? 'Star' : 'Planet', `/planets?body=${body.id}`);
    recordDiscovery(body.id);
  }, [body.id, body.name, body.type, setSelectedBodyId, recordDiscovery]);

  const maxDia = Math.max(body.diameterKm, compareBody.diameterKm);
  const bodyPx = Math.max(18, (body.diameterKm / maxDia) * 110);
  const comparePx = Math.max(18, (compareBody.diameterKm / maxDia) * 110);

  const weightRows = useMemo(
    () =>
      PLANETS_ONLY.map((p) => ({
        id: p.id,
        name: p.name,
        gravity: p.surfaceGravityMs2,
        weight: calculateBodyWeight(earthWeight, p.surfaceGravityMs2),
        color: p.accentColor,
      })),
    [earthWeight]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Planet Explorer"
        subtitle="Inspect high-detail procedural 3D worlds, planetary telemetry, atmospheric compositions, side-by-side comparisons, and gravitational weight calculations."
        provenance="HISTORICAL"
        source={`${body.source} · Moon count reference: ${body.moonsSourceDate}`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={isSaved ? 'default' : 'outline'}
              onClick={() => toggleSavedObject({ id: body.id, name: body.name, kind: 'Planet', route: `/planets?body=${body.id}` })}
            >
              <Bookmark className="h-3.5 w-3.5" /> {isSaved ? 'Saved' : 'Save'}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => navigate('/assistant')}>
              <Sparkles className="h-3.5 w-3.5" /> Ask Cosmo AI
            </Button>
          </div>
        }
      />

      {/* Body selector pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex max-w-full gap-1.5 overflow-x-auto sm:flex-wrap">
          {SOLAR_SYSTEM_DATA.map((b) => (
            <button
              key={b.id}
              type="button"
              aria-pressed={body.id === b.id}
              onClick={() => setParams({ body: b.id })}
              className={`rounded-md px-3 py-1.5 font-mono text-xs border transition-all ${
                body.id === b.id
                  ? 'border-sky-400 bg-sky-500/20 text-white shadow-glow-sm'
                  : 'border-sky-400/15 bg-slate-900/50 text-slate-300 hover:border-sky-400/40'
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>

        {/* Earth-only Planet View vs CesiumJS Earth Map toggle */}
        {body.id === 'earth' && (
          <div className="flex rounded-md border border-cyan-400/30 bg-[#050b18]/85 p-0.5 font-mono text-xs">
            <button
              type="button"
              aria-pressed={earthViewMode === 'planet'}
              onClick={() => setParams({ body: 'earth' })}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 transition-colors ${
                earthViewMode === 'planet' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="h-3.5 w-3.5" /> Planet View
            </button>
            <button
              type="button"
              aria-pressed={earthViewMode === 'map'}
              onClick={() => setParams({ body: 'earth', mode: 'map' })}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 transition-colors ${
                earthViewMode === 'map' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" /> Earth Map
            </button>
          </div>
        )}
      </div>

      {/* Lazy-loaded CesiumJS 3D Earth Map Mode (Three.js Planet View unmounted!) */}
      {body.id === 'earth' && earthViewMode === 'map' ? (
        <Suspense fallback={<LoadingScreen label="Loading CesiumJS 3D Earth Map..." />}>
          <WebGLBoundary fallbackTitle="Earth Map unavailable"><EarthMapExplorer /></WebGLBoundary>
        </Suspense>
      ) : (
      <>
      {/* Main 3D Inspector + Telemetry */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5 overflow-hidden">
          <div className="relative h-[360px] w-full bg-[#02040a]">
            <SpaceCanvas cameraPosition={planetCamera.current} fov={40} enableBloom={body.id === 'sun'}>
              <ambientLight
                intensity={lightingMode === 'daylight' ? 0.85 : lightingMode === 'night' ? 0.16 : 0.18}
                color={lightingMode === 'night' ? '#8ab4ff' : '#dce8ff'}
              />
              <directionalLight
                position={[12, 5, 10]}
                intensity={lightingMode === 'daylight' ? 2.15 : lightingMode === 'night' ? 0.42 : 2.65}
                color="#fff6e8"
              />
              {lightingMode === 'daylight' && (
                <directionalLight position={[-10, -4, 6]} intensity={0.95} color="#b8d4ff" />
              )}
              {lightingMode === 'realistic' && (
                <directionalLight position={[-10, -4, -6]} intensity={0.22} color="#3b82f6" />
              )}
              <Starfield radius={120} countMultiplier={0.5} drift={false} />
              {body.id === 'sun' ? (
                <SunMesh key="body-sun" radius={2.0} />
              ) : (
                <PlanetMesh
                  key={`body-${body.id}`}
                  body={body}
                  radius={body.hasRings ? 1.55 : 1.9}
                  rotationSpeed={0.65}
                  sunPosition={[12, 5, 10]}
                  lightingMode={lightingMode}
                />
              )}
              <OrbitControls ref={controls} enablePan={false} minDistance={3.4} maxDistance={11}
                onEnd={() => {
                  if (controls.current) planetCamera.current = controls.current.object.position.toArray();
                }}
              />
            </SpaceCanvas>
            {/* Phase 1 Illumination Mode Switcher */}
            {body.id !== 'sun' && (
              <div className="absolute top-2.5 left-2.5 z-10 flex rounded-md border border-sky-400/25 bg-[#050b18]/85 p-0.5 backdrop-blur-md font-mono text-[10px]">
                {(
                  [
                    { id: 'daylight', label: 'Daylight', icon: Sun },
                    { id: 'night', label: 'Night', icon: Moon },
                    { id: 'realistic', label: 'Realistic', icon: Eclipse },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={lightingMode === id}
                    onClick={() => setLightingMode(id)}
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 transition-colors ${
                      lightingMode === id
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {label}
                  </button>
                ))}
              </div>
            )}
            <div className="pointer-events-none absolute bottom-2 left-3 font-mono text-[10px] text-slate-400">
              Drag to rotate · Pinch or scroll to zoom · Mode: {lightingMode}
            </div>
          </div>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <CardTitle className="text-2xl">{body.name}</CardTitle>
                  <p className="text-xs text-sky-300">{body.subtitle}</p>
                </div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  {body.type.replace('-', ' ')}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-slate-300">{body.description}</p>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 font-mono text-xs">
                <div className="rounded-md bg-slate-900/70 p-2.5 border border-sky-400/10">
                  <div className="text-[9px] text-slate-500 uppercase">Diameter</div>
                  <div className="mt-0.5 text-slate-100">{formatDistanceKm(body.diameterKm, unitSystem)}</div>
                </div>
                <div className="rounded-md bg-slate-900/70 p-2.5 border border-sky-400/10">
                  <div className="text-[9px] text-slate-500 uppercase">Mass</div>
                  <div className="mt-0.5 text-slate-100">{body.massDisplay}</div>
                </div>
                <div className="rounded-md bg-slate-900/70 p-2.5 border border-sky-400/10">
                  <div className="text-[9px] text-slate-500 uppercase">Surface Gravity</div>
                  <div className="mt-0.5 text-sky-300">{body.surfaceGravityMs2} m/s²</div>
                </div>
                <div className="rounded-md bg-slate-900/70 p-2.5 border border-sky-400/10">
                  <div className="text-[9px] text-slate-500 uppercase">Mean Temp</div>
                  <div className="mt-0.5 text-amber-200">{formatTemperature(body.meanTempC, unitSystem)}</div>
                </div>
                <div className="rounded-md bg-slate-900/70 p-2.5 border border-sky-400/10">
                  <div className="text-[9px] text-slate-500 uppercase">Distance</div>
                  <div className="mt-0.5 text-slate-100">{body.distanceAU ? `${body.distanceAU} AU` : 'Origin'}</div>
                </div>
                <div className="rounded-md bg-slate-900/70 p-2.5 border border-sky-400/10">
                  <div className="text-[9px] text-slate-500 uppercase">Orbital Period</div>
                  <div className="mt-0.5 text-slate-100">{body.orbitalPeriodDays ? formatOrbitalPeriod(body.orbitalPeriodDays) : '—'}</div>
                </div>
                <div className="rounded-md bg-slate-900/70 p-2.5 border border-sky-400/10">
                  <div className="text-[9px] text-slate-500 uppercase">Rotation Period</div>
                  <div className="mt-0.5 text-slate-100">{formatRotationPeriod(body.rotationPeriodHours)}</div>
                </div>
                <div className="rounded-md bg-slate-900/70 p-2.5 border border-sky-400/10">
                  <div className="text-[9px] text-slate-500 uppercase">Known Moons</div>
                  <div className="mt-0.5 text-slate-100">{body.knownMoons}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Atmosphere & Facts */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Atmospheric Composition (%)</CardTitle>
              </CardHeader>
              <CardContent className="h-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={body.atmosphere} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={10} />
                    <YAxis type="category" dataKey="formula" stroke="#94a3b8" fontSize={11} width={48} />
                    <RechartsTooltip
                      contentStyle={{ background: '#071020', border: '1px solid rgba(56,189,248,0.3)', borderRadius: 6, fontSize: 11 }}
                    />
                    <Bar dataKey="percentage" radius={[0, 4, 4, 0]}>
                      {body.atmosphere.map((g) => (
                        <Cell key={g.name} fill={g.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Scientific Highlights</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {body.facts.map((f, i) => (
                  <div key={i} className="flex gap-2 text-xs text-slate-300 leading-relaxed">
                    <span className="font-mono text-sky-400">0{i + 1}</span>
                    <span>{f}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Planet Comparison Tool */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <CardTitle className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-sky-300" />
            Compare Worlds: {body.name} vs {compareBody.name}
          </CardTitle>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Compare with:</span>
            <select
              value={compareId}
              onChange={(e) => setCompareId(e.target.value)}
              aria-label="Select planet to compare"
              className="rounded-md border border-sky-400/25 bg-slate-900 px-2.5 py-1 text-xs text-slate-100 focus-ring"
            >
              {SOLAR_SYSTEM_DATA.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 items-center">
            <div className="flex items-center justify-around py-4 rounded-lg bg-slate-950/60 border border-sky-400/10">
              <div className="flex flex-col items-center gap-2">
                <div
                  className="rounded-full shadow-lg border border-white/15"
                  style={{ width: bodyPx, height: bodyPx, background: `radial-gradient(circle at 30% 30%, #ffffff55, ${body.color})` }}
                />
                <span className="font-mono text-[11px] text-slate-200">{body.name}</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div
                  className="rounded-full shadow-lg border border-white/15"
                  style={{ width: comparePx, height: comparePx, background: `radial-gradient(circle at 30% 30%, #ffffff55, ${compareBody.color})` }}
                />
                <span className="font-mono text-[11px] text-slate-200">{compareBody.name}</span>
              </div>
            </div>

            <div className="md:col-span-2 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-sky-400/15 text-left font-mono text-[10px] uppercase text-slate-400">
                    <th className="py-2 pr-3">Metric</th>
                    <th className="py-2 pr-3 text-sky-300">{body.name}</th>
                    <th className="py-2 text-indigo-300">{compareBody.name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-400/10 font-mono text-[11px]">
                  <tr>
                    <td className="py-2 text-slate-400">Diameter</td>
                    <td>{formatDistanceKm(body.diameterKm, unitSystem)}</td>
                    <td>{formatDistanceKm(compareBody.diameterKm, unitSystem)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Relative Mass</td>
                    <td>{formatMassRelativeToEarth(body.massKg)}</td>
                    <td>{formatMassRelativeToEarth(compareBody.massKg)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Surface Gravity</td>
                    <td>{body.surfaceGravityMs2} m/s²</td>
                    <td>{compareBody.surfaceGravityMs2} m/s²</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Mean Temperature</td>
                    <td>{formatTemperature(body.meanTempC, unitSystem)}</td>
                    <td>{formatTemperature(compareBody.meanTempC, unitSystem)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Orbital Period</td>
                    <td>{body.orbitalPeriodDays ? formatOrbitalPeriod(body.orbitalPeriodDays) : '—'}</td>
                    <td>{compareBody.orbitalPeriodDays ? formatOrbitalPeriod(compareBody.orbitalPeriodDays) : '—'}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Top Atmosphere Gas</td>
                    <td>{body.atmosphere[0]?.name} ({body.atmosphere[0]?.percentage}%)</td>
                    <td>{compareBody.atmosphere[0]?.name} ({compareBody.atmosphere[0]?.percentage}%)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Earth-Weight Calculator */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <CardTitle className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-emerald-300" />
            Weight Across the Solar System
          </CardTitle>
          <div className="flex items-center gap-2">
            <label htmlFor="earth-weight-input" className="text-xs text-slate-400">
              Your Earth Weight ({unitSystem === 'imperial' ? 'lb' : 'kg'}):
            </label>
            <Input
              id="earth-weight-input"
              type="number"
              min={1}
              max={1000}
              value={earthWeight}
              onChange={(e) => setEarthWeight(Math.max(0, Number(e.target.value) || 0))}
              className="w-24 h-8 font-mono text-xs"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9">
            {weightRows.map((row) => (
              <div
                key={row.id}
                className={`rounded-md border p-2.5 text-center ${
                  row.id === body.id ? 'border-sky-400 bg-sky-500/15' : 'border-sky-400/12 bg-slate-900/50'
                }`}
              >
                <div className="font-mono text-[10px] text-slate-400">{row.name}</div>
                <div className="mt-1 font-display text-base font-semibold text-white tabular-nums">
                  {row.weight.toFixed(1)}
                </div>
                <div className="font-mono text-[9px] text-sky-300/70">{row.gravity} m/s²</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      </>
      )}
    </div>
  );
}
