import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Pause,
  RotateCcw,
  Rewind,
  FastForward,
  Eye,
  Tag,
  Crosshair,
  ExternalLink,
  Info,
  Bookmark,
  Camera,
  Navigation,
  PanelRightClose,
  PanelRightOpen,
  Map as MapIcon,
} from 'lucide-react';
import { SimulationHud, HudPanel } from '@/components/shared/SimulationHud';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { SolarSystemScene, type SolarCameraPreset } from '@/components/three/SolarSystemScene';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/controls';
import { DataBadge } from '@/components/shared/DataBadge';
import { SOLAR_SYSTEM_DATA, getBodyById } from '@/data/planets';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useExplorerStore } from '@/store/useExplorerStore';
import { useProgressStore } from '@/store/useProgressStore';
import { formatDistanceKm, formatOrbitalPeriod, formatTemperature } from '@/lib/utils';
import type { CelestialBody } from '@/types/astronomy';

export default function SolarSystemPage() {
  const navigate = useNavigate();
  const touchKeys = useRef(new Set<string>());
  const simDaysRef = useRef(0);
  const [playing, setPlaying] = useState(true);
  const [timeSpeed, setTimeSpeed] = useState(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [orbitOpacity, setOrbitOpacity] = useState(0.28);
  const [resetSignal, setResetSignal] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<SolarCameraPreset>('perspective');
  const [presetSignal, setPresetSignal] = useState(0);
  const [flightMode, setFlightMode] = useState(false);
  const [flightStats, setFlightStats] = useState({ speed: 0, dist: 0 });
  const [simDateLabel, setSimDateLabel] = useState(() => new Date().toISOString().slice(0, 10));
  const [showInfo, setShowInfo] = useState(true);

  const scaleMode = useSettingsStore((s) => s.scaleMode);
  const showOrbits = useSettingsStore((s) => s.showOrbits);
  const showLabels = useSettingsStore((s) => s.showLabels);
  const unitSystem = useSettingsStore((s) => s.unitSystem);
  const updateSetting = useSettingsStore((s) => s.updateSetting);

  const selectedBodyId = useExplorerStore((s) => s.selectedBodyId);
  const followBodyId = useExplorerStore((s) => s.followBodyId);
  const setSelectedBodyId = useExplorerStore((s) => s.setSelectedBodyId);
  const setFollowBodyId = useExplorerStore((s) => s.setFollowBodyId);
  const toggleSavedObject = useExplorerStore((s) => s.toggleSavedObject);
  const isSaved = useExplorerStore((s) => s.isSaved(selectedBodyId));
  const recordDiscovery = useProgressStore((s) => s.recordDiscovery);

  const selectedBody = getBodyById(selectedBodyId);

  // Keyboard shortcuts: Space = Play/Pause, R = Reset
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'r' && !flightMode) {
        handleReset();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flightMode]);

  // Display simulated date
  useEffect(() => {
    const baseMs = Date.now();
    const id = window.setInterval(() => {
      const dt = new Date(baseMs + simDaysRef.current * 86400000);
      setSimDateLabel(dt.toISOString().slice(0, 10));
    }, 350);
    return () => window.clearInterval(id);
  }, []);

  const handleSelect = (body: CelestialBody) => {
    setSelectedBodyId(body.id, body.name, body.type === 'star' ? 'Star' : 'Planet', `/planets?body=${body.id}`);
    recordDiscovery(body.id);
    setShowInfo(true);
  };

  const handleReset = () => {
    simDaysRef.current = 0;
    setDirection(1);
    setTimeSpeed(1);
    setFollowBodyId(null);
    setFlightMode(false);
    setResetSignal((n) => n + 1);
  };

  const handleDateJump = (isoDate: string) => {
    const targetMs = Date.parse(isoDate);
    if (!Number.isFinite(targetMs)) return;
    simDaysRef.current = (targetMs - Date.now()) / 86400000;
    setSimDateLabel(isoDate);
  };

  const applyPreset = (p: SolarCameraPreset) => {
    setFollowBodyId(null);
    setFlightMode(false);
    setCameraPreset(p);
    setPresetSignal((s) => s + 1);
  };

  const distFromEarthAU = Math.abs(selectedBody.distanceAU - 1.0);

  return (
    <div className="simulation-view relative h-full w-full overflow-hidden bg-void">
      <SpaceCanvas cameraPosition={[0, 28, 58]} fov={46} bloomThreshold={0.78}>
        <SolarSystemScene
          selectedId={selectedBodyId}
          followId={followBodyId}
          playing={playing}
          timeSpeed={timeSpeed * direction}
          simDaysRef={simDaysRef}
          showOrbits={showOrbits}
          orbitOpacity={orbitOpacity}
          showLabels={showLabels}
          scaleMode={scaleMode}
          cameraPreset={cameraPreset}
          presetSignal={presetSignal}
          flightMode={flightMode}
          touchKeys={touchKeys}
          onFlightTelemetry={(speed, dist) => setFlightStats({ speed, dist })}
          onSelect={handleSelect}
          resetSignal={resetSignal}
        />
      </SpaceCanvas>

      <SimulationHud>
      <HudPanel label="Camera">

      {/* Top Left Scale, Camera Presets & Flight Mode */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-sm">
        <div className="glass-panel rounded-md px-2.5 py-1.5 flex flex-wrap items-center gap-2">
          <DataBadge provenance="SIMULATED" />
          <div className="flex rounded border border-sky-400/20 overflow-hidden text-[10px] font-mono">
            <button
              type="button"
              onClick={() => updateSetting('scaleMode', 'educational')}
              className={`px-2 py-0.5 ${scaleMode === 'educational' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              Educational
            </button>
            <button
              type="button"
              onClick={() => updateSetting('scaleMode', 'realistic')}
              className={`px-2 py-0.5 ${scaleMode === 'realistic' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              Realistic
            </button>
          </div>
          <Button
            size="sm"
            variant={flightMode ? 'cyber' : 'outline'}
            className="h-6 px-2 text-[10px]"
            onClick={() => {
              touchKeys.current.clear();
              setFlightMode((v) => !v);
              setFollowBodyId(null);
            }}
          >
            <Navigation className="h-3 w-3" /> {flightMode ? 'Exit Flight' : 'Flight Mode'}
          </Button>
        </div>

        <div className="glass-panel rounded-md px-2.5 py-1.5 flex flex-wrap items-center gap-1 font-mono text-[10px]">
          <Camera className="h-3 w-3 text-sky-400 mr-1" />
          {(['perspective', 'top', 'cinematic'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => applyPreset(p)}
              className={`rounded px-2 py-0.5 uppercase border ${
                cameraPreset === p && !flightMode
                  ? 'border-sky-400 bg-sky-500/20 text-white'
                  : 'border-sky-400/12 text-slate-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {flightMode ? (
          <div className="glass-panel rounded-md border border-cyan-400/35 bg-cyan-950/50 px-3 py-2 font-mono text-[10px] text-cyan-100 space-y-1">
            <div className="flex flex-wrap gap-1">
              {Object.entries({ w: 'Forward', s: 'Back', a: 'Left', d: 'Right', e: 'Up', q: 'Down', shift: 'Boost' }).map(([key, label]) => (
                <button type="button" key={key} className="touch-none select-none rounded bg-sky-900/70 px-2 active:bg-sky-500"
                  onPointerDown={e => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    touchKeys.current.add(key);
                  }}
                  onLostPointerCapture={() => touchKeys.current.delete(key)}
                  onPointerCancel={() => touchKeys.current.delete(key)}
                  onPointerUp={() => touchKeys.current.delete(key)}>
                  {label}
                </button>
              ))}
            </div>
            <div><strong>WASD</strong> thrust · <strong>Q/E</strong> up/down · <strong>Shift</strong> boost</div>
            <div className="flex justify-between text-cyan-300">
              <span>Vel: {flightStats.speed.toFixed(1)} u/s</span>
              <span>Target: {flightStats.dist.toFixed(1)} u</span>
            </div>
          </div>
        ) : scaleMode === 'educational' ? (
          <div className="glass-panel rounded-md px-2.5 py-1.5 text-[10px] text-slate-300/90 flex items-start gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 text-sky-400 mt-0.5" />
            <span>Educational scale exaggerates planet sizes and compresses distances. Positions use Keplerian approximations.</span>
          </div>
        ) : null}
      </div>

      </HudPanel>
      <HudPanel label="Objects">
      {/* Top Right Quick Body Selector with color thumbnails */}
      <div className="absolute top-3 right-3 z-20 flex flex-wrap justify-end gap-1 max-w-lg">
        {SOLAR_SYSTEM_DATA.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              handleSelect(b);
              setFlightMode(false);
              setFollowBodyId(b.id);
            }}
            className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-mono text-[10px] border transition-all ${
              selectedBodyId === b.id
                ? 'border-sky-400 bg-sky-500/25 text-white'
                : 'border-sky-400/15 bg-[#050b18]/78 text-slate-300 hover:border-sky-400/45'
            }`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full border border-white/25"
              style={{ background: b.color }}
            />
            {b.name}
          </button>
        ))}
      </div>

      </HudPanel>
      <HudPanel label="Info" onOpen={() => setShowInfo(true)}>
      {/* Collapsible Floating Info Panel */}
      {!showInfo ? (
        <button
          type="button"
          onClick={() => setShowInfo(true)}
          aria-label="Open object info panel"
          className="absolute right-3 bottom-20 z-20 glass-panel rounded-md p-2 text-sky-300 inline-flex"
        >
          <PanelRightOpen className="h-4 w-4" />
        </button>
      ) : (
        <aside className="absolute right-3 bottom-20 z-20 w-[295px] max-w-[calc(100vw-24px)] glass-panel-strong rounded-lg p-3.5 text-xs block">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="hud-label">{selectedBody.type.replace('-', ' ')}</div>
              <h2 className="font-display text-lg font-semibold text-white">{selectedBody.name}</h2>
              <p className="text-[11px] text-sky-300/80">{selectedBody.subtitle}</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  toggleSavedObject({ id: selectedBody.id, name: selectedBody.name, kind: 'Planet', route: `/planets?body=${selectedBody.id}` })
                }
                aria-label="Bookmark celestial body"
                className={`rounded p-1.5 border ${isSaved ? 'border-amber-400/50 bg-amber-500/15 text-amber-300' : 'border-sky-400/15 text-slate-400 hover:text-white'}`}
              >
                <Bookmark className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                aria-label="Collapse info panel"
                className="rounded p-1.5 border border-sky-400/15 text-slate-400 hover:text-white"
              >
                <PanelRightClose className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-slate-300 line-clamp-3">{selectedBody.description}</p>

          <div className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-[10px]">
            <div className="rounded bg-slate-900/70 p-1.5">
              <div className="text-slate-500">Diameter</div>
              <div className="text-slate-100">{formatDistanceKm(selectedBody.diameterKm, unitSystem)}</div>
            </div>
            <div className="rounded bg-slate-900/70 p-1.5">
              <div className="text-slate-500">Gravity</div>
              <div className="text-slate-100">{selectedBody.surfaceGravityMs2} m/s²</div>
            </div>
            <div className="rounded bg-slate-900/70 p-1.5">
              <div className="text-slate-500">Mean Temp</div>
              <div className="text-slate-100">{formatTemperature(selectedBody.meanTempC, unitSystem)}</div>
            </div>
            <div className="rounded bg-slate-900/70 p-1.5">
              <div className="text-slate-500">Orbit Period</div>
              <div className="text-slate-100">
                {selectedBody.orbitalPeriodDays ? formatOrbitalPeriod(selectedBody.orbitalPeriodDays) : 'Center'}
              </div>
            </div>
            <div className="col-span-2 rounded bg-slate-900/70 p-1.5 flex justify-between">
              <span className="text-slate-500">Sun / Earth Δ (approx)</span>
              <span className="text-cyan-300">
                {selectedBody.distanceAU.toFixed(2)} AU / {distFromEarthAU.toFixed(2)} AU
              </span>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={followBodyId === selectedBody.id ? 'default' : 'secondary'}
                className="flex-1 text-[11px] h-8"
                onClick={() => {
                  setFlightMode(false);
                  setFollowBodyId(followBodyId === selectedBody.id ? null : selectedBody.id);
                }}
              >
                <Crosshair className="h-3 w-3" />
                {followBodyId === selectedBody.id ? 'Following' : 'Follow'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 text-[11px] h-8"
                onClick={() => navigate(`/planets?body=${selectedBody.id}`)}
              >
                Details <ExternalLink className="h-3 w-3" />
              </Button>
            </div>
            {selectedBody.id === 'earth' && (
              <Button
                size="sm"
                variant="cyber"
                className="w-full text-[11px] h-8"
                onClick={() => navigate('/planets?body=earth&mode=map')}
              >
                <MapIcon className="h-3.5 w-3.5" /> Explore Earth Map
              </Button>
            )}
          </div>
          <div className="mt-2 font-mono text-[9px] text-slate-500">Source: {selectedBody.source}</div>
        </aside>
      )}

      </HudPanel>
      <HudPanel label="Time">
      {/* Bottom Simulation Controls Dock */}
      <div className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 w-[calc(100%-24px)] max-w-4xl">
        <div className="glass-panel-strong rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setDirection(-1)} title="Reverse timeline">
              <Rewind className={`h-3.5 w-3.5 ${direction === -1 ? 'text-sky-300' : ''}`} />
            </Button>
            <Button size="icon" variant="default" className="h-8 w-8" onClick={() => setPlaying((p) => !p)} title="Play/Pause (Space)" aria-pressed={playing}>
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setDirection(1)} title="Forward timeline">
              <FastForward className={`h-3.5 w-3.5 ${direction === 1 ? 'text-sky-300' : ''}`} />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleReset} title="Reset simulation & camera (R)">
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>

          <input
            type="date"
            aria-label="Simulation date"
            value={simDateLabel}
            onChange={(e) => handleDateJump(e.target.value)}
            className="h-7 rounded border border-sky-400/20 bg-slate-950/70 px-2 font-mono text-[10px] text-sky-200 focus-ring"
          />

          <div className="flex items-center gap-2 min-w-[125px] flex-1 max-w-[180px]">
            <span className="font-mono text-[10px] text-slate-400 shrink-0">
              {direction === -1 ? '−' : ''}{timeSpeed.toFixed(1)}×
            </span>
            <Slider label="Simulation speed" min={0.1} max={10} step={0.1} value={timeSpeed} onChange={setTimeSpeed} />
          </div>

          <div className="flex items-center gap-2 min-w-[110px] max-w-[150px]">
            <span className="font-mono text-[10px] text-slate-400 shrink-0">Orbit {Math.round(orbitOpacity * 100)}%</span>
            <Slider label="Orbit opacity" min={0.05} max={0.85} step={0.05} value={orbitOpacity} onChange={setOrbitOpacity} />
          </div>

          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant={showOrbits ? 'secondary' : 'ghost'}
              className="h-7 px-2 text-[10px]"
              onClick={() => updateSetting('showOrbits', !showOrbits)}
            >
              <Eye className="h-3 w-3" /> Orbits
            </Button>
            <Button
              size="sm"
              variant={showLabels ? 'secondary' : 'ghost'}
              className="h-7 px-2 text-[10px]"
              onClick={() => updateSetting('showLabels', !showLabels)}
            >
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
