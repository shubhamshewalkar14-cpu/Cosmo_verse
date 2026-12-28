import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw, Plus, Trash2, ArrowUpRight, Magnet, GitCommit, Save, Download, FolderOpen } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line as ReLine, YAxis, Tooltip } from 'recharts';
import { SimulationHud, HudPanel } from '@/components/shared/SimulationHud';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { GravityScene } from '@/components/three/GravityScene';
import { Button } from '@/components/ui/button';
import { Input, Slider, Switch } from '@/components/ui/controls';
import { DataBadge } from '@/components/shared/DataBadge';
import { SANDBOX_PRESETS } from '@/data/sandboxPresets';
import { computeSystemEnergy, stepVelocityVerlet } from '@/lib/physicsEngine';
import type { SimBody, SimConfig, SimMetrics } from '@/types/physics';
import { useProgressStore } from '@/store/useProgressStore';
import { useExplorerStore } from '@/store/useExplorerStore';

function hydratePresetBodies(presetIndex: number): SimBody[] {
  const preset = SANDBOX_PRESETS[presetIndex] || SANDBOX_PRESETS[0];
  return preset.bodies.map((b) => ({
    ...b,
    position: { ...b.position },
    velocity: { ...b.velocity },
    trail: [{ ...b.position }],
  }));
}

export default function GravitySandboxPage() {
  const [presetId, setPresetId] = useState(SANDBOX_PRESETS[0].id);
  const preset = SANDBOX_PRESETS.find((p) => p.id === presetId) || SANDBOX_PRESETS[0];

  const [bodies, setBodies] = useState<SimBody[]>(() => hydratePresetBodies(0));
  const [playing, setPlaying] = useState(true);
  const [speedMult, setSpeedMult] = useState(1);
  const [mergeOnCollision, setMergeOnCollision] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [showVel, setShowVel] = useState(true);
  const [showGrav, setShowGrav] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<'presets' | 'add' | 'telemetry'>('presets');
  const [metrics, setMetrics] = useState<SimMetrics>({
    time: 0,
    energy: { kinetic: 0, potential: 0, total: 0, driftPercent: 0 },
    collisions: 0,
    bodyCount: 2,
  });
  const [energyHistory, setEnergyHistory] = useState<Array<{ t: number; K: number; U: number; E: number }>>([]);

  // New body form state
  const [newName, setNewName] = useState('Rogue Planet');
  const [newKind, setNewKind] = useState<'star' | 'planet' | 'asteroid'>('planet');
  const [newMass, setNewMass] = useState(4);
  const [newRadius, setNewRadius] = useState(0.45);
  const [newPosX, setNewPosX] = useState(0);
  const [newPosZ, setNewPosZ] = useState(-10);
  const [newVelX, setNewVelX] = useState(3.2);
  const [newVelZ, setNewVelZ] = useState(0);

  const workerRef = useRef<Worker | null>(null);
  const workerBusyRef = useRef(false);
  const bodiesRef = useRef(bodies);
  const metricsRef = useRef(metrics);
  const initialEnergyRef = useRef<number | undefined>(undefined);
  const recordSandboxRun = useProgressStore((s) => s.recordSandboxRun);
  const setContextLabel = useExplorerStore((s) => s.setContextLabel);

  bodiesRef.current = bodies;
  metricsRef.current = metrics;

  const loadPreset = useCallback(
    (id: string) => {
      const idx = Math.max(0, SANDBOX_PRESETS.findIndex((p) => p.id === id));
      const p = SANDBOX_PRESETS[idx];
      const next = hydratePresetBodies(idx);
      const initE = computeSystemEnergy(next, p.G, p.softening);
      initialEnergyRef.current = initE.total;
      setPresetId(p.id);
      setBodies(next);
      setSelectedId(next[1]?.id || next[0]?.id || null);
      setMetrics({ time: 0, energy: initE, collisions: 0, bodyCount: next.length });
      setEnergyHistory([{ t: 0, K: initE.kinetic, U: initE.potential, E: initE.total }]);
      setContextLabel(`Sandbox: ${p.name}`);
      recordSandboxRun();
    },
    [recordSandboxRun, setContextLabel]
  );

  useEffect(() => {
    loadPreset(SANDBOX_PRESETS[0].id);
  }, []);

  // Initialize Web Worker (with synchronous fallback if Worker unsupported)
  useEffect(() => {
    try {
      const w = new Worker(new URL('../workers/gravityWorker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e) => {
        workerBusyRef.current = false;
        if (e.data?.type === 'result') {
          setBodies(e.data.bodies);
          setMetrics(e.data.metrics);
          setEnergyHistory((prev) => [
            ...prev.slice(-49),
            {
              t: Number(e.data.metrics.time.toFixed(1)),
              K: Number(e.data.metrics.energy.kinetic.toFixed(1)),
              U: Number(e.data.metrics.energy.potential.toFixed(1)),
              E: Number(e.data.metrics.energy.total.toFixed(1)),
            },
          ]);
        }
      };
      workerRef.current = w;
      return () => {
        w.terminate();
        workerRef.current = null;
      };
    } catch {
      workerRef.current = null;
    }
  }, []);

  // Fixed-rate simulation loop
  useEffect(() => {
    if (!playing) return;
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      const cfg: SimConfig = {
        G: preset.G,
        softening: preset.softening,
        dt: Math.min(0.06, preset.dt * speedMult),
        substeps: preset.substeps,
        mergeOnCollision,
        maxBodies: 24,
        maxTrailLength: 160,
      };
      if (workerRef.current && !workerBusyRef.current) {
        workerBusyRef.current = true;
        workerRef.current.postMessage({
          type: 'step',
          bodies: bodiesRef.current,
          config: cfg,
          initialTotalEnergy: initialEnergyRef.current,
          time: metricsRef.current.time,
          collisions: metricsRef.current.collisions,
        });
      } else if (!workerRef.current) {
        const res = stepVelocityVerlet(bodiesRef.current, cfg, initialEnergyRef.current);
        setBodies(res.bodies);
        setMetrics((m) => ({
          time: m.time + cfg.dt,
          energy: res.energy,
          collisions: m.collisions + res.collisions,
          bodyCount: res.bodies.length,
        }));
      }
    }, 33);
    return () => window.clearInterval(interval);
  }, [playing, preset, speedMult, mergeOnCollision]);

  const handleAddBody = (e: React.FormEvent) => {
    e.preventDefault();
    if (bodies.length >= 24) return;
    const color = newKind === 'star' ? '#fbbf24' : newKind === 'asteroid' ? '#a8a29e' : '#34d399';
    const nextBody: SimBody = {
      id: `custom-${Date.now()}`,
      name: newName.trim() || 'Body',
      kind: newKind,
      mass: Math.max(0.01, Math.min(300, newMass)),
      radius: Math.max(0.15, Math.min(2.2, newRadius)),
      position: { x: newPosX, y: 0, z: newPosZ },
      velocity: { x: newVelX, y: 0, z: newVelZ },
      color,
      emissive: newKind === 'star',
      trail: [{ x: newPosX, y: 0, z: newPosZ }],
    };
    const nextBodies = [...bodies, nextBody];
    initialEnergyRef.current = computeSystemEnergy(nextBodies, preset.G, preset.softening).total;
    setBodies(nextBodies);
    setSelectedId(nextBody.id);
  };

  const handleDeleteSelected = () => {
    if (!selectedId) return;
    const next = bodies.filter((b) => b.id !== selectedId);
    setBodies(next);
    setSelectedId(next[0]?.id || null);
  };

  const handleSaveExperiment = () => {
    try {
      localStorage.setItem('cosmoverse-sandbox-saved-v1', JSON.stringify({ presetId, bodies, metrics }));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleLoadExperiment = () => {
    try {
      const raw = localStorage.getItem('cosmoverse-sandbox-saved-v1');
      if (!raw) return;
      const parsed = JSON.parse(raw) as { presetId?: string; bodies?: SimBody[]; metrics?: SimMetrics };
      if (Array.isArray(parsed.bodies) && parsed.bodies.length > 0) {
        setBodies(parsed.bodies);
        if (parsed.presetId) setPresetId(parsed.presetId);
        if (parsed.metrics) setMetrics(parsed.metrics);
        setSelectedId(parsed.bodies[0].id);
      }
    } catch {
      // Ignore invalid saved JSON
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), presetId, metrics, bodies }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cosmoverse-sandbox-${presetId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedBody = bodies.find((b) => b.id === selectedId);
  const distanceFromOrigin = selectedBody
    ? Math.hypot(selectedBody.position.x, selectedBody.position.y, selectedBody.position.z)
    : 0;
  const speedMag = selectedBody
    ? Math.hypot(selectedBody.velocity.x, selectedBody.velocity.y, selectedBody.velocity.z)
    : 0;

  return (
    <div className="simulation-view relative h-full w-full overflow-hidden bg-void">
      <SpaceCanvas cameraPosition={[0, preset.cameraDistance * 0.65, preset.cameraDistance]} fov={46} bloomThreshold={0.7}>
        <GravityScene
          bodies={bodies}
          G={preset.G}
          softening={preset.softening}
          selectedId={selectedId}
          showTrails={showTrails}
          showVelocityVectors={showVel}
          showGravityVectors={showGrav}
          showLabels={showLabels}
          onSelect={setSelectedId}
        />
      </SpaceCanvas>

      <SimulationHud>
      <HudPanel label="Status">

      {/* Top left status */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto glass-panel rounded-md px-3 py-1.5 flex flex-wrap items-center gap-2 text-xs">
          <DataBadge provenance="SIMULATED" />
          <span className="font-mono text-[10px] text-slate-300">Velocity Verlet (Web Worker)</span>
          <span className="text-slate-600">|</span>
          <span className="font-mono text-[10px] text-sky-300">t = {metrics.time.toFixed(1)}s</span>
          <span className="font-mono text-[10px] text-slate-400">Bodies: {bodies.length}/24</span>
        </div>
      </div>

      </HudPanel>
      <HudPanel label="Lab">
      {/* Right panel */}
      <aside className="absolute right-3 top-3 bottom-16 z-20 w-[308px] max-w-[calc(100vw-24px)] glass-panel-strong rounded-lg flex flex-col overflow-hidden text-xs">
        <div className="flex border-b border-sky-400/15 font-mono text-[10px] uppercase tracking-wider">
          {(['presets', 'add', 'telemetry'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setPanelTab(t)}
              className={`flex-1 py-2.5 ${panelTab === t ? 'bg-sky-500/15 text-sky-200 border-b-2 border-sky-400' : 'text-slate-400'}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {panelTab === 'presets' && (
            <>
              <div className="space-y-1.5">
                {SANDBOX_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => loadPreset(p.id)}
                    className={`w-full rounded-md border p-2.5 text-left transition-colors ${
                      presetId === p.id
                        ? 'border-sky-400 bg-sky-500/15'
                        : 'border-sky-400/12 bg-slate-900/50 hover:border-sky-400/35'
                    }`}
                  >
                    <div className="font-display text-xs font-semibold text-white">{p.name}</div>
                    <div className="text-[10px] text-sky-300/80">{p.subtitle}</div>
                    <p className="mt-1 text-[10px] text-slate-400 leading-snug">{p.description}</p>
                  </button>
                ))}
              </div>
              <div className="rounded bg-indigo-500/10 border border-indigo-400/20 p-2 text-[10px] text-indigo-200">
                <strong>Try this:</strong> {preset.experimentGoal}
              </div>
            </>
          )}

          {panelTab === 'add' && (
            <form onSubmit={handleAddBody} className="space-y-2.5">
              <div>
                <label className="hud-label">Name</label>
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} className="mt-1 h-8 text-xs" />
              </div>
              <div className="flex gap-2">
                {(['star', 'planet', 'asteroid'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setNewKind(k)}
                    className={`flex-1 rounded border py-1 font-mono text-[10px] uppercase ${newKind === k ? 'border-sky-400 bg-sky-500/20 text-white' : 'border-sky-400/15 text-slate-400'}`}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="hud-label">Mass</label>
                  <Input type="number" step="0.5" value={newMass} onChange={(e) => setNewMass(Number(e.target.value))} className="mt-1 h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="hud-label">Radius</label>
                  <Input type="number" step="0.05" value={newRadius} onChange={(e) => setNewRadius(Number(e.target.value))} className="mt-1 h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="hud-label">Pos X</label>
                  <Input type="number" step="0.5" value={newPosX} onChange={(e) => setNewPosX(Number(e.target.value))} className="mt-1 h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="hud-label">Pos Z</label>
                  <Input type="number" step="0.5" value={newPosZ} onChange={(e) => setNewPosZ(Number(e.target.value))} className="mt-1 h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="hud-label">Vel X</label>
                  <Input type="number" step="0.2" value={newVelX} onChange={(e) => setNewVelX(Number(e.target.value))} className="mt-1 h-8 text-xs font-mono" />
                </div>
                <div>
                  <label className="hud-label">Vel Z</label>
                  <Input type="number" step="0.2" value={newVelZ} onChange={(e) => setNewVelZ(Number(e.target.value))} className="mt-1 h-8 text-xs font-mono" />
                </div>
              </div>
              <Button type="submit" size="sm" className="w-full" disabled={bodies.length >= 24}>
                <Plus className="h-3.5 w-3.5" /> Spawn Body
              </Button>

              {selectedBody && (
                <div className="border-t border-sky-400/12 pt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-semibold text-white">{selectedBody.name}</span>
                    <Button type="button" size="sm" variant="danger" className="h-7 px-2 text-[10px]" onClick={handleDeleteSelected}>
                      <Trash2 className="h-3 w-3" /> Remove
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                    <div className="rounded bg-slate-900/70 p-1.5">
                      <div className="text-slate-500">Speed</div>
                      <div className="text-cyan-300">{speedMag.toFixed(2)} u/s</div>
                    </div>
                    <div className="rounded bg-slate-900/70 p-1.5">
                      <div className="text-slate-500">Origin Dist</div>
                      <div className="text-slate-100">{distanceFromOrigin.toFixed(2)} u</div>
                    </div>
                  </div>
                </div>
              )}
            </form>
          )}

          {panelTab === 'telemetry' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                <div className="rounded bg-slate-900/80 p-2 border border-cyan-400/15">
                  <div className="text-slate-500">Kinetic (K)</div>
                  <div className="text-cyan-300 text-xs">{metrics.energy.kinetic.toFixed(1)}</div>
                </div>
                <div className="rounded bg-slate-900/80 p-2 border border-rose-400/15">
                  <div className="text-slate-500">Potential (U)</div>
                  <div className="text-rose-300 text-xs">{metrics.energy.potential.toFixed(1)}</div>
                </div>
                <div className="rounded bg-slate-900/80 p-2 border border-sky-400/15">
                  <div className="text-slate-500">Total (K+U)</div>
                  <div className="text-sky-200 text-xs">{metrics.energy.total.toFixed(1)}</div>
                </div>
                <div className="rounded bg-slate-900/80 p-2 border border-amber-400/15">
                  <div className="text-slate-500">Drift / Merges</div>
                  <div className="text-amber-200 text-xs">
                    {metrics.energy.driftPercent.toFixed(2)}% / {metrics.collisions}
                  </div>
                </div>
              </div>

              <div className="h-[130px] rounded bg-slate-950/70 p-2 border border-sky-400/10">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={energyHistory}>
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ background: '#071020', border: '1px solid rgba(56,189,248,0.25)', fontSize: 10 }} />
                    <ReLine type="monotone" dataKey="K" stroke="#22d3ee" dot={false} strokeWidth={1.5} />
                    <ReLine type="monotone" dataKey="U" stroke="#f43f5e" dot={false} strokeWidth={1.5} />
                    <ReLine type="monotone" dataKey="E" stroke="#fbbf24" dot={false} strokeWidth={1.8} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 border-t border-sky-400/12 pt-2">
                <label className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>Merge on collision</span>
                  <Switch checked={mergeOnCollision} onCheckedChange={setMergeOnCollision} label="Merge on collision" />
                </label>
                <label className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>Show labels</span>
                  <Switch checked={showLabels} onCheckedChange={setShowLabels} label="Show labels" />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-sky-400/12">
                <Button type="button" size="sm" variant="secondary" className="h-7 px-2 text-[10px]" onClick={handleSaveExperiment}>
                  <Save className="h-3 w-3" /> Save
                </Button>
                <Button type="button" size="sm" variant="secondary" className="h-7 px-2 text-[10px]" onClick={handleLoadExperiment}>
                  <FolderOpen className="h-3 w-3" /> Load
                </Button>
                <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-[10px]" onClick={handleExportJson}>
                  <Download className="h-3 w-3" /> JSON
                </Button>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Uses softened Newtonian gravity (F = Gm₁m₂/(r²+ε²)) in normalized simulation units. Yellow = total energy, Cyan = kinetic, Rose = potential.
              </p>
            </div>
          )}
        </div>
      </aside>

      </HudPanel>
      <HudPanel label="Controls">
      {/* Bottom control dock */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2 glass-panel-strong rounded-lg px-3 py-2 max-w-[calc(100%-340px)]">
        <Button size="icon" variant="default" className="h-8 w-8" onClick={() => setPlaying((p) => !p)} title={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </Button>
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => loadPreset(presetId)} title="Reset preset">
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
        <div className="flex items-center gap-2 w-28">
          <span className="font-mono text-[10px] text-slate-400">{speedMult.toFixed(1)}×</span>
          <Slider label="Time step multiplier" min={0.2} max={2.4} step={0.1} value={speedMult} onChange={setSpeedMult} />
        </div>
        <Button size="sm" variant={showTrails ? 'secondary' : 'ghost'} className="h-8 text-[10px]" onClick={() => setShowTrails((v) => !v)}>
          <GitCommit className="h-3 w-3" /> Trails
        </Button>
        <Button size="sm" variant={showVel ? 'secondary' : 'ghost'} className="h-8 text-[10px]" onClick={() => setShowVel((v) => !v)}>
          <ArrowUpRight className="h-3 w-3 text-cyan-300" /> Vel
        </Button>
        <Button size="sm" variant={showGrav ? 'secondary' : 'ghost'} className="h-8 text-[10px]" onClick={() => setShowGrav((v) => !v)}>
          <Magnet className="h-3 w-3 text-rose-300" /> Grav
        </Button>
      </div>
      </HudPanel>
      </SimulationHud>
    </div>
  );
}
