import React, { useMemo, useState, useEffect } from 'react';
import { Info, Calculator, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { SimulationHud, HudPanel } from '@/components/shared/SimulationHud';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { BlackHoleScene } from '@/components/three/BlackHoleScene';
import { Slider } from '@/components/ui/controls';
import { DataBadge } from '@/components/shared/DataBadge';
import { BLACK_HOLE_PRESETS } from '@/data/blackHoles';
import { calculateSchwarzschildRadiusKm, calculateTimeDilationFactor } from '@/lib/orbitalMath';
import { useProgressStore } from '@/store/useProgressStore';
import { useExplorerStore } from '@/store/useExplorerStore';

export default function BlackHolePage() {
  const [presetId, setPresetId] = useState('sagittarius-a');
  const [logMass, setLogMass] = useState(() => Math.log10(BLACK_HOLE_PRESETS[0].massSolarMasses));
  const [diskIntensity, setDiskIntensity] = useState(1.0);
  const [diskTempK, setDiskTempK] = useState(6500);
  const [inclinationDeg, setInclinationDeg] = useState(16);
  const [simSpeed, setSimSpeed] = useState(1.0);
  const [observerRatio, setObserverRatio] = useState(3.0);
  const [activeTab, setActiveTab] = useState<'controls' | 'guide'>('controls');
  const [panelOpen, setPanelOpen] = useState(true);

  const recordBlackHoleExperiment = useProgressStore((s) => s.recordBlackHoleExperiment);
  const setContextLabel = useExplorerStore((s) => s.setContextLabel);

  const preset = BLACK_HOLE_PRESETS.find((p) => p.id === presetId) || BLACK_HOLE_PRESETS[0];

  useEffect(() => {
    setLogMass(Math.log10(preset.massSolarMasses));
    recordBlackHoleExperiment();
    setContextLabel(preset.name);
  }, [preset.id, preset.massSolarMasses, preset.name, recordBlackHoleExperiment, setContextLabel]);

  const massSolar = useMemo(() => Math.pow(10, logMass), [logMass]);
  const rsKm = useMemo(() => calculateSchwarzschildRadiusKm(massSolar), [massSolar]);
  const timeDilation = useMemo(() => calculateTimeDilationFactor(observerRatio), [observerRatio]);
  const visualScale = useMemo(() => Math.max(0.7, Math.min(1.42, 0.72 + (logMass - 1) * 0.068)), [logMass]);

  const formatRs = (km: number) => {
    if (km >= 1e9) return `${(km / 1e9).toFixed(2)}B km (${(km / 1.496e8).toFixed(1)} AU)`;
    if (km >= 1e6) return `${(km / 1e6).toFixed(2)}M km`;
    return `${km.toLocaleString(undefined, { maximumFractionDigits: 1 })} km`;
  };

  return (
    <div className="simulation-view relative h-full w-full overflow-hidden bg-void">
      <SpaceCanvas cameraPosition={[0, 4.4, 16.2]} fov={45} bloomThreshold={0.48}>
        <BlackHoleScene
          preset={preset}
          diskIntensity={diskIntensity}
          diskTemperatureK={diskTempK}
          simSpeed={simSpeed}
          visualScale={visualScale}
          inclinationDeg={inclinationDeg}
        />
      </SpaceCanvas>

      <SimulationHud>
      <HudPanel label="Presets">

      {/* Preset bar + Scientific honesty notice */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-lg">
        <div className="glass-panel rounded-md p-1.5 flex flex-wrap gap-1.5">
          {BLACK_HOLE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPresetId(p.id)}
              className={`rounded px-2.5 py-1 font-mono text-[11px] border transition-colors ${
                presetId === p.id
                  ? 'border-amber-400/80 bg-amber-500/20 text-amber-100'
                  : 'border-sky-400/15 bg-slate-900/60 text-slate-300 hover:border-sky-400/40'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div className="glass-panel rounded-md px-2.5 py-1.5 flex items-start gap-1.5 text-[10px] text-slate-300 max-w-sm">
          <Info className="h-3.5 w-3.5 shrink-0 text-amber-300 mt-0.5" />
          <span>Shader-based gravitational lensing approximation for education—not an exact general relativity ray-tracer.</span>
        </div>
      </div>

      </HudPanel>
      <HudPanel label="Controls" onOpen={() => setPanelOpen(true)}>
      {!panelOpen ? (
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          aria-label="Open black hole panel"
          className="absolute right-3 top-3 z-20 glass-panel rounded-md p-2 text-amber-300"
        >
          <PanelRightOpen className="h-4 w-4" />
        </button>
      ) : (
        <aside className="absolute right-3 top-3 bottom-3 z-20 w-[315px] max-w-[calc(100vw-24px)] glass-panel-strong rounded-lg flex flex-col overflow-hidden text-xs">
          <div className="flex items-center border-b border-sky-400/15">
            <button
              type="button"
              onClick={() => setActiveTab('controls')}
              className={`flex-1 py-2.5 font-mono text-[11px] uppercase tracking-wider ${activeTab === 'controls' ? 'bg-sky-500/15 text-sky-200 border-b-2 border-sky-400' : 'text-slate-400'}`}
            >
              Lab Controls
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`flex-1 py-2.5 font-mono text-[11px] uppercase tracking-wider ${activeTab === 'guide' ? 'bg-sky-500/15 text-sky-200 border-b-2 border-sky-400' : 'text-slate-400'}`}
            >
              Physics Guide
            </button>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Collapse panel"
              className="px-2.5 text-slate-400 hover:text-white"
            >
              <PanelRightClose className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {activeTab === 'controls' ? (
              <>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="hud-label">{preset.category}</span>
                    <DataBadge provenance="SIMULATED" />
                  </div>
                  <h2 className="mt-1 font-display text-lg font-semibold text-white">{preset.name}</h2>
                  <p className="text-[11px] text-amber-200/80">{preset.hostGalaxy} · {preset.distance}</p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{preset.description}</p>
                </div>

                <div className="space-y-3 border-t border-sky-400/12 pt-3">
                  <div>
                    <div className="flex justify-between font-mono text-[10px] mb-1">
                      <span className="text-slate-400">Mass (log₁₀ M☉)</span>
                      <span className="text-amber-200">{massSolar >= 1e6 ? `${(massSolar / 1e6).toFixed(2)}M` : massSolar.toFixed(1)} M☉</span>
                    </div>
                    <Slider label="Black hole mass" min={0.5} max={10.2} step={0.05} value={logMass} onChange={setLogMass} />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono text-[10px] mb-1">
                      <span className="text-slate-400">Disk Temperature</span>
                      <span className="text-cyan-200">{diskTempK.toLocaleString()} K</span>
                    </div>
                    <Slider label="Disk temperature" min={3000} max={18000} step={250} value={diskTempK} onChange={setDiskTempK} />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono text-[10px] mb-1">
                      <span className="text-slate-400">Brightness / Intensity</span>
                      <span className="text-sky-200">{diskIntensity.toFixed(2)}</span>
                    </div>
                    <Slider label="Accretion disk intensity" min={0.3} max={1.5} step={0.05} value={diskIntensity} onChange={setDiskIntensity} />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono text-[10px] mb-1">
                      <span className="text-slate-400">Camera Inclination</span>
                      <span className="text-sky-200">{inclinationDeg}°</span>
                    </div>
                    <Slider label="Camera inclination" min={-45} max={75} step={1} value={inclinationDeg} onChange={setInclinationDeg} />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono text-[10px] mb-1">
                      <span className="text-slate-400">Simulation Speed</span>
                      <span className="text-sky-200">{simSpeed.toFixed(1)}×</span>
                    </div>
                    <Slider label="Simulation speed" min={0} max={3} step={0.1} value={simSpeed} onChange={setSimSpeed} />
                  </div>
                </div>

                <div className="rounded-md border border-amber-400/20 bg-slate-950/60 p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5 font-display text-xs font-semibold text-amber-200">
                    <Calculator className="h-3.5 w-3.5" />
                    Schwarzschild & Time Dilation
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">r_s = 2GM / c² (exact analytic GR formula)</div>
                  <div className="rounded bg-slate-900/90 p-2 font-mono">
                    <div className="text-[9px] text-slate-500 uppercase">Event Horizon Radius (r_s)</div>
                    <div className="text-xs text-white mt-0.5">{formatRs(rsKm)}</div>
                  </div>
                  <div>
                    <div className="flex justify-between font-mono text-[10px] mb-1">
                      <span className="text-slate-400">Observer Radius (r / r_s)</span>
                      <span className="text-cyan-300">{observerRatio.toFixed(2)} r_s</span>
                    </div>
                    <Slider label="Observer distance ratio" min={1.05} max={15} step={0.05} value={observerRatio} onChange={setObserverRatio} />
                  </div>
                  <div className="rounded bg-slate-900/90 p-2 font-mono">
                    <div className="text-[9px] text-slate-500 uppercase">Relative Clock Rate (√(1 − r_s/r))</div>
                    <div className="text-xs text-cyan-300 mt-0.5">{(timeDilation * 100).toFixed(2)}% of distant time</div>
                  </div>
                </div>

                <div className="font-mono text-[9px] text-slate-500">
                  Source: {preset.source} ({preset.sourceDate})
                </div>
              </>
            ) : (
              <div className="space-y-3 text-[11px] leading-relaxed text-slate-300">
                <div>
                  <h4 className="font-display text-xs font-semibold text-sky-300">Event Horizon</h4>
                  <p className="mt-0.5 text-slate-400">The one-way boundary where escape velocity equals c. For non-rotating black holes, r_s = 2GM/c².</p>
                </div>
                <div>
                  <h4 className="font-display text-xs font-semibold text-sky-300">Photon Ring</h4>
                  <p className="mt-0.5 text-slate-400">A razor-thin ring of light bent nearly completely around the black hole shadow at r ≈ 1.5 r_s (photon sphere).</p>
                </div>
                <div>
                  <h4 className="font-display text-xs font-semibold text-sky-300">Doppler Beaming</h4>
                  <p className="mt-0.5 text-slate-400">Plasma moving toward the observer appears brighter and blueshifted; receding plasma appears dimmer and redshifted.</p>
                </div>
                <div>
                  <h4 className="font-display text-xs font-semibold text-sky-300">Gravitational Lensing</h4>
                  <p className="mt-0.5 text-slate-400">Extreme spacetime curvature bends light from the rear accretion disk above and below the black hole shadow.</p>
                </div>
                <div>
                  <h4 className="font-display text-xs font-semibold text-sky-300">Time Dilation</h4>
                  <p className="mt-0.5 text-slate-400">Clocks deeper inside the gravitational well tick slower relative to faraway observers.</p>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
      </HudPanel>
      </SimulationHud>
    </div>
  );
}
