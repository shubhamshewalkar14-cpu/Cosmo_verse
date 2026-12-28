import { useSearchParams } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import { Info, Tag, Compass, Camera, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { SimulationHud, HudPanel } from '@/components/shared/SimulationHud';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { GalaxyScene, type GalaxyCameraPreset } from '@/components/three/GalaxyScene';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/controls';
import { DataBadge } from '@/components/shared/DataBadge';
import { GALAXIES_DATA } from '@/data/galaxies';
import { useProgressStore } from '@/store/useProgressStore';
import { useExplorerStore } from '@/store/useExplorerStore';

export default function GalaxyExplorerPage() {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('id') ?? 'milky-way';
  const setSelectedId = (id:string) => setParams({id});
  const [density, setDensity] = useState(1);
  const [rotSpeed, setRotSpeed] = useState(1);
  const [showMarker, setShowMarker] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<GalaxyCameraPreset>('cinematic');
  const [presetSignal, setPresetSignal] = useState(0);
  const [infoOpen, setInfoOpen] = useState(true);

  const recordGalaxyView = useProgressStore((s) => s.recordGalaxyView);
  const setContextLabel = useExplorerStore((s) => s.setContextLabel);

  const galaxy = GALAXIES_DATA.find((g) => g.id === selectedId) || GALAXIES_DATA[0];

  useEffect(() => {
    recordGalaxyView(galaxy.id);
    setContextLabel(`${galaxy.name} Galaxy`);
  }, [galaxy.id, galaxy.name, recordGalaxyView, setContextLabel]);

  const applyPreset = (p: GalaxyCameraPreset) => {
    setCameraPreset(p);
    setPresetSignal((s) => s + 1);
  };

  return (
    <div className="simulation-view relative h-full w-full overflow-hidden bg-void">
      <SpaceCanvas cameraPosition={[14, 17, 29]} fov={44} bloomThreshold={0.62}>
        <GalaxyScene
          galaxy={galaxy}
          densityMultiplier={density}
          rotationSpeed={rotSpeed}
          showSolarMarker={showMarker}
          showLabels={showLabels}
          cameraPreset={cameraPreset}
          presetSignal={presetSignal}
        />
      </SpaceCanvas>

      <SimulationHud>
      <HudPanel label="Galaxies">

      {/* Top left selector + disclaimer */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-md">
        <div className="glass-panel rounded-md p-1.5 flex flex-wrap gap-1.5">
          {GALAXIES_DATA.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setSelectedId(g.id);
                applyPreset('cinematic');
              }}
              className={`rounded px-2.5 py-1 font-mono text-[11px] border transition-colors ${
                selectedId === g.id
                  ? 'border-sky-400 bg-sky-500/25 text-white'
                  : 'border-sky-400/15 bg-slate-900/60 text-slate-300 hover:border-sky-400/40'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>

        <div className="glass-panel rounded-md px-2.5 py-1.5 flex items-start gap-1.5 text-[10px] text-slate-300 max-w-sm">
          <Info className="h-3.5 w-3.5 shrink-0 text-amber-300 mt-0.5" />
          <span>GPU GLSL educational representation—not an exact astrometric star map.</span>
        </div>
      </div>

      </HudPanel>
      <HudPanel label="Galaxy info" onOpen={() => setInfoOpen(true)}>
      {/* Collapsible Info panel */}
      {!infoOpen ? (
        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          aria-label="Open galaxy info panel"
          className="absolute right-3 top-3 z-20 glass-panel rounded-md p-2 text-sky-300 hover:border-sky-400/50"
        >
          <PanelRightOpen className="h-4 w-4" />
        </button>
      ) : (
        <aside className="absolute right-3 top-3 z-20 w-[285px] max-w-[calc(100vw-24px)] glass-panel-strong rounded-lg p-3.5 text-xs block">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="hud-label">{galaxy.catalogId}</span>
              <DataBadge provenance="SIMULATED" />
            </div>
            <button
              type="button"
              onClick={() => setInfoOpen(false)}
              aria-label="Collapse info panel"
              className="rounded p-1 text-slate-400 hover:text-white"
            >
              <PanelRightClose className="h-3.5 w-3.5" />
            </button>
          </div>
          <h2 className="mt-1 font-display text-lg font-semibold text-white">{galaxy.name} Galaxy</h2>
          <p className="text-[11px] text-sky-300">{galaxy.classification}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-300">{galaxy.description}</p>

          <div className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-[10px]">
            <div className="rounded bg-slate-900/70 p-2">
              <div className="text-slate-500">Diameter</div>
              <div className="text-slate-100">{galaxy.diameterLy.toLocaleString()} ly</div>
            </div>
            <div className="rounded bg-slate-900/70 p-2">
              <div className="text-slate-500">Distance</div>
              <div className="text-slate-100">{galaxy.distanceMLy === 0 ? 'Home' : `${galaxy.distanceMLy}M ly`}</div>
            </div>
            <div className="col-span-2 rounded bg-slate-900/70 p-2">
              <div className="text-slate-500">Estimated Stars</div>
              <div className="text-sky-200">{galaxy.estimatedStars}</div>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 border-t border-sky-400/12 pt-2.5">
            {galaxy.facts.slice(0, 2).map((f, i) => (
              <p key={i} className="text-[11px] text-slate-400 leading-snug">
                • {f}
              </p>
            ))}
          </div>
          <div className="mt-2 font-mono text-[9px] text-slate-500">Source: {galaxy.source}</div>
        </aside>
      )}

      </HudPanel>
      <HudPanel label="Controls">
      {/* Bottom controls dock with camera presets */}
      <div className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 w-[calc(100%-24px)] max-w-4xl">
        <div className="glass-panel-strong rounded-lg px-3.5 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1 font-mono text-[10px]">
            <Camera className="h-3.5 w-3.5 text-sky-400 mr-1" />
            {(['cinematic', 'top', 'side', 'core'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyPreset(p)}
                className={`rounded px-2 py-1 uppercase border transition-colors ${
                  cameraPreset === p ? 'border-sky-400 bg-sky-500/20 text-white' : 'border-sky-400/12 text-slate-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 min-w-[130px] flex-1">
            <span className="font-mono text-[10px] text-slate-400 shrink-0">Density {density.toFixed(1)}×</span>
            <Slider label="Star density" min={0.3} max={1.6} step={0.1} value={density} onChange={setDensity} />
          </div>
          <div className="flex items-center gap-2 min-w-[120px] flex-1">
            <span className="font-mono text-[10px] text-slate-400 shrink-0">Spin {rotSpeed.toFixed(1)}×</span>
            <Slider label="Rotation speed" min={0} max={4} step={0.1} value={rotSpeed} onChange={setRotSpeed} />
          </div>
          <div className="flex items-center gap-1">
            {galaxy.id === 'milky-way' && (
              <Button size="sm" variant={showMarker ? 'secondary' : 'ghost'} className="h-7 text-[10px] px-2" onClick={() => setShowMarker((v) => !v)}>
                <Compass className="h-3 w-3" /> Sun
              </Button>
            )}
            <Button size="sm" variant={showLabels ? 'secondary' : 'ghost'} className="h-7 text-[10px] px-2" onClick={() => setShowLabels((v) => !v)}>
              <Tag className="h-3 w-3" /> Labels
            </Button>
          </div>
        </div>
      </div>
      </HudPanel>
      </SimulationHud>
    </div>
  );
}
