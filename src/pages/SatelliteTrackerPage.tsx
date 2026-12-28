import { useBackend } from '@/lib/backend';
import React, { useEffect, useMemo, useState } from 'react';
import { Search, Crosshair, AlertTriangle, Globe2, Orbit } from 'lucide-react';
import { SimulationHud, HudPanel } from '@/components/shared/SimulationHud';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { SatelliteScene } from '@/components/three/SatelliteScene';
import type { LightingMode } from '@/components/three/PlanetMesh';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/controls';
import { DataBadge } from '@/components/shared/DataBadge';
import { Badge } from '@/components/ui/badge';
import { fetchSatellites } from '@/lib/apiClient';
import { propagateSatellite } from '@/lib/satellitePropagation';
import type { SatelliteCategory, SatelliteRecord } from '@/types/satellite';
import { BUNDLED_SATELLITES } from '@/data/satellites';
import { useExplorerStore } from '@/store/useExplorerStore';

const CATEGORIES: Array<{ id: 'all' | SatelliteCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'station', label: 'Stations' },
  { id: 'telescope', label: 'Telescopes' },
  { id: 'gps', label: 'GPS' },
  { id: 'weather', label: 'Weather' },
  { id: 'starlink', label: 'Starlink' },
];

export default function SatelliteTrackerPage() {
  const recovery = useBackend(s => s.recovery);
  const [satellites, setSatellites] = useState<SatelliteRecord[]>(BUNDLED_SATELLITES);
  const [provenance, setProvenance] = useState<'LIVE' | 'CACHED' | 'OFFLINE'>('OFFLINE');
  const [sourceLabel, setSourceLabel] = useState('Bundled demonstration elements');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | SatelliteCategory>('all');
  const [selectedId, setSelectedId] = useState('iss');
  const [showOrbits, setShowOrbits] = useState(true);
  const [showGroundTrack, setShowGroundTrack] = useState(true);
  const [trackSelected, setTrackSelected] = useState(false);
  const [lightingMode, setLightingMode] = useState<LightingMode>('daylight');
  const [tickDate, setTickDate] = useState(() => new Date());
  const setContextLabel = useExplorerStore((s) => s.setContextLabel);

  useEffect(() => {
    const controller = new AbortController();
    fetchSatellites(controller.signal).then((res) => {
      if (controller.signal.aborted) return;
      setSatellites(res.items);
      setProvenance(res.provenance);
      setSourceLabel(res.source);
    });
    return () => controller.abort();
  }, [recovery]);

  // Re-propagate positions once per second
  useEffect(() => {
    const id = window.setInterval(() => setTickDate(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return satellites.filter((s) => {
      const catOk = category === 'all' || s.category === category;
      const qOk = !q || s.name.toLowerCase().includes(q) || s.noradId.includes(q);
      return catOk && qOk;
    });
  }, [satellites, search, category]);

  const positions = useMemo(
    () => filtered.map((sat) => propagateSatellite(sat, tickDate)),
    [filtered, tickDate]
  );

  const selectedSat = filtered.find((s) => s.id === selectedId) || filtered[0] || satellites[0];
  const selectedPos = positions.find(p => p.id === selectedSat.id) ?? propagateSatellite(selectedSat, tickDate);

  useEffect(() => {
    setContextLabel(selectedSat.name);
  }, [selectedSat.name, setContextLabel]);

  return (
    <div className="simulation-view relative h-full w-full overflow-hidden bg-void">
      <SpaceCanvas cameraPosition={[0, 2.2, 7.6]} fov={42} enableBloom={false}>
        <SatelliteScene
          satellites={filtered}
          positions={positions}
          selectedId={selectedSat.id}
          showOrbits={showOrbits}
          showGroundTrack={showGroundTrack}
          trackSelected={trackSelected}
          epochDate={tickDate}
          lightingMode={lightingMode}
          onSelect={setSelectedId}
        />
      </SpaceCanvas>

      <SimulationHud>
      <HudPanel label="Satellites">

      {/* Left Sidebar: Search & List */}
      <aside className="absolute top-3 left-3 bottom-3 z-20 w-[275px] max-w-[calc(100vw-24px)] glass-panel-strong rounded-lg flex flex-col overflow-hidden text-xs">
        <div className="p-3 border-b border-sky-400/12 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-display font-semibold text-white">Tracked Objects</span>
            <DataBadge provenance={provenance} />
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search satellites" placeholder="Search name or NORAD..."
              className="pl-8 h-8 text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`rounded px-2 py-0.5 font-mono text-[10px] border ${
                  category === c.id ? 'border-sky-400 bg-sky-500/20 text-white' : 'border-sky-400/12 text-slate-400 hover:text-slate-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {!filtered.length && <p role="status">No matching satellites.</p>}
          {filtered.map((sat) => {
            const active = sat.id === selectedSat.id;
            return (
              <button
                key={sat.id}
                type="button"
                onClick={() => setSelectedId(sat.id)}
                className={`w-full rounded-md border p-2 text-left transition-colors ${
                  active ? 'border-sky-400 bg-sky-500/15' : 'border-transparent hover:border-sky-400/20 hover:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-100 truncate">{sat.name}</span>
                  <span className="font-mono text-[9px] text-slate-500">{sat.noradId}</span>
                </div>
                <div className="mt-0.5 font-mono text-[9px] uppercase text-sky-300/75">{sat.category}</div>
              </button>
            );
          })}
        </div>
      </aside>

      </HudPanel>
      <HudPanel label="Telemetry">
      {/* Right telemetry card */}
      <aside className="absolute right-3 bottom-3 max-h-[calc(100%-24px)] overflow-y-auto z-20 w-[300px] max-w-[calc(100vw-24px)] glass-panel-strong rounded-lg p-3.5 text-xs space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <DataBadge provenance="ESTIMATE" />
              <Badge variant="default">NORAD {selectedSat.noradId}</Badge>
            </div>
            <h2 className="mt-1 font-display text-base font-semibold text-white">{selectedSat.name}</h2>
            <p className="text-[11px] text-slate-400">{selectedSat.operator}</p>
          </div>
        </div>

        <p className="font-mono text-[10px] text-sky-200">
          Epoch: {selectedSat.epochIso}
          {selectedSat.downloadedAt && <><br />Downloaded: {selectedSat.downloadedAt}</>}
        </p>
        {selectedPos.error || !filtered.length ? (
          <p role="alert">{selectedPos.error || 'Clear filters to resume tracking.'}</p>
        ) : <>
        {selectedPos.isStale && (
          <div className="rounded border border-amber-400/30 bg-amber-500/10 p-2 flex items-start gap-2 text-[10px] text-amber-200">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              Stale orbital elements ({Math.floor(selectedPos.ageHours)} h from epoch; limit 72 h).
              Position may be unreliable. {provenance === 'OFFLINE' && 'Offline demonstration only.'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
          <div className="rounded bg-slate-900/70 p-2">
            <div className="text-slate-500">Latitude</div>
            <div className="text-slate-100">{selectedPos.latitudeDeg.toFixed(2)}°</div>
          </div>
          <div className="rounded bg-slate-900/70 p-2">
            <div className="text-slate-500">Longitude</div>
            <div className="text-slate-100">{selectedPos.longitudeDeg.toFixed(2)}°</div>
          </div>
          <div className="rounded bg-slate-900/70 p-2">
            <div className="text-slate-500">Altitude (Est.)</div>
            <div className="text-cyan-300">{selectedPos.altitudeKm.toFixed(0)} km</div>
          </div>
          <div className="rounded bg-slate-900/70 p-2">
            <div className="text-slate-500">Velocity (Est.)</div>
            <div className="text-emerald-300">{selectedPos.velocityKms.toFixed(2)} km/s</div>
          </div>
          <div className="col-span-2 rounded bg-slate-900/70 p-2 flex justify-between">
            <span className="text-slate-500">Orbital Period</span>
            <span className="text-slate-100">{selectedPos.orbitalPeriodMin.toFixed(1)} min</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant={trackSelected ? 'default' : 'secondary'} className="h-8 text-[10px] flex-1" aria-pressed={trackSelected} onClick={() => setTrackSelected((v) => !v)}>
            <Crosshair className="h-3 w-3" /> {trackSelected ? 'Tracking' : 'Track'}
          </Button>
          <Button size="sm" variant={showOrbits ? 'secondary' : 'ghost'} className="h-8 text-[10px]" onClick={() => setShowOrbits((v) => !v)}>
            <Orbit className="h-3 w-3" /> Orbit
          </Button>
          <Button size="sm" variant={showGroundTrack ? 'secondary' : 'ghost'} className="h-8 text-[10px]" onClick={() => setShowGroundTrack((v) => !v)}>
            <Globe2 className="h-3 w-3" /> Ground
          </Button>
        </div>

        </>}
        <div className="flex rounded border border-sky-400/20 overflow-hidden font-mono text-[10px]">
          {(['daylight', 'night', 'realistic'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setLightingMode(m)}
              className={`flex-1 py-1 capitalize ${
                lightingMode === m ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="font-mono text-[9px] text-slate-500 border-t border-sky-400/10 pt-2">
          SGP4 via Satellite.js · {sourceLabel}
        </div>
      </aside>
      </HudPanel>
      </SimulationHud>
    </div>
  );
}
