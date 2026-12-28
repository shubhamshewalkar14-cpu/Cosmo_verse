import { useBackend } from '@/lib/backend';
import React, { useRef, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { OrbitControls } from '@react-three/drei';
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Info,
  Sparkles,
  Maximize2,
  Minimize2,
  Globe,
  Compass,
} from 'lucide-react';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { Starfield } from '@/components/three/Starfield';
import { ExoplanetRenderer } from '@/components/three/ExoplanetRenderer';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataBadge } from '@/components/shared/DataBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/controls';
import {
  estimateSurfaceGravityMs2,
  fetchExoplanets,
  formatMaybeValue,
  getExoplanetPalette,
  starTempToHex,
  triggerExoplanetSync,
} from '@/lib/exoplanetApi';
import type { ExoplanetQueryResponse, ExoplanetRecord } from '@/types/exoplanet';
import { OFFLINE_EXOPLANETS } from '@/data/exoplanetsOffline';
import { useExplorerStore } from '@/store/useExplorerStore';

type ViewMode = 'discover' | 'planet';

function PlanetThumbnail({ planet }: { planet: ExoplanetRecord }) {
  const pal = getExoplanetPalette(planet);
  return (
    <div
      className="relative h-12 w-12 shrink-0 rounded-full border border-white/15 shadow-inner overflow-hidden"
      style={{
        background: `radial-gradient(circle at 32% 30%, ${pal.accent}cc, ${pal.secondary} 45%, ${pal.base} 88%)`,
      }}
      title={`${planet.planet_class} (artist-inspired thumbnail)`}
    >
      <div
        className="absolute inset-0 rounded-full"
        style={{ boxShadow: `inset -8px -6px 14px rgba(0,0,0,0.68), 0 0 12px ${pal.atmosphere}40` }}
      />
    </div>
  );
}

export default function ExoplanetsPage() {
  const recovery = useBackend(s => s.recovery);
  const navigate = useNavigate();
  const setContextLabel = useExplorerStore((s) => s.setContextLabel);

  const [mode, setMode] = useState<ViewMode>('planet');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [method, setMethod] = useState('All');
  const [planetClass, setPlanetClass] = useState('All');
  const [sortBy, setSortBy] = useState('disc_year');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [data, setData] = useState<ExoplanetQueryResponse>({
    total_confirmed: OFFLINE_EXOPLANETS.length,
    loaded_count: OFFLINE_EXOPLANETS.length,
    filtered_total: OFFLINE_EXOPLANETS.length,
    page: 1,
    limit: 18,
    last_synced: 'Loading...',
    provenance: 'OFFLINE',
    source: 'Bundled reference · checking archive…',
    methods: ['Radial Velocity', 'Transit'],
    classes: ['Gas Giant', 'Hot Jupiter', 'Rocky', 'Sub-Neptune', 'Super-Earth'],
    items: OFFLINE_EXOPLANETS,
  });

  const [selected, setSelected] = useState<ExoplanetRecord>(OFFLINE_EXOPLANETS[1]); // TRAPPIST-1 e

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(t);
  }, [search]);

  const pending = useRef<AbortController>();
  const loadCatalog = useCallback(async () => {
    pending.current?.abort();
    const controller = pending.current = new AbortController();
    setLoading(true);
    try {
      const res = await fetchExoplanets({
        page,
        limit: 18,
        search: debouncedSearch,
        method,
        planetClass,
        sortBy,
        sortDir,
      }, controller.signal);
      if (!controller.signal.aborted) setData(res);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [page, debouncedSearch, method, planetClass, sortBy, sortDir]);

  useEffect(() => {
    loadCatalog();
    return () => pending.current?.abort();
  }, [loadCatalog, recovery]);

  useEffect(() => {
    setContextLabel(`${selected.pl_name} (Exoplanet)`);
  }, [selected.pl_name, setContextLabel]);

  const handleSync = async () => {
    setSyncing(true);
    await triggerExoplanetSync();
    await loadCatalog();
    setSyncing(false);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore policy error
    }
  };

  const totalPages = Math.max(1, Math.ceil(data.filtered_total / data.limit));
  const estGravity = estimateSurfaceGravityMs2(selected);
  const starColor = starTempToHex(selected.st_teff);

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <PageHeader
        title="Exoplanet Explorer"
        subtitle="Catalog integrated with the NASA Exoplanet Archive TAP API (pscomppars). Missing measurements are strictly displayed as Not Available."
        provenance={data.provenance}
        source={`${data.source} · ${data.provenance === 'OFFLINE' ? 'Reference subset' : 'Total Confirmed'}: ${data.total_confirmed.toLocaleString()} · Loaded: ${data.loaded_count.toLocaleString()} · Last Sync: ${
          data.last_synced && data.last_synced.includes('T')
            ? new Date(data.last_synced).toLocaleString()
            : data.last_synced || 'Unknown'
        }`}
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={syncing} onClick={handleSync}>
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync NASA Archive'}
            </Button>
            <Button size="sm" variant="ghost" onClick={toggleFullscreen} title="Toggle fullscreen">
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </Button>
          </div>
        }
      />

      {/* View Mode Bar (Phase 2 active modes; later phases honestly labeled) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/12 pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant={mode === 'discover' ? 'default' : 'secondary'} onClick={() => setMode('discover')}>
            <Compass className="h-3.5 w-3.5" /> Discover ({data.filtered_total.toLocaleString()})
          </Button>
          <Button size="sm" variant={mode === 'planet' ? 'default' : 'secondary'} onClick={() => setMode('planet')}>
            <Globe className="h-3.5 w-3.5" /> Planet View
          </Button>
          {['Star System', 'Galaxy Map', 'Compare', 'Discovery Lab'].map((upcoming) => (
            <span
              key={upcoming}
              title="Scheduled for upcoming Phase 3–5 upgrade"
              className="rounded-md border border-slate-700/70 bg-slate-900/40 px-2.5 py-1.5 font-mono text-[10px] text-slate-500 cursor-not-allowed"
            >
              {upcoming} · Planned
            </span>
          ))}
        </div>
        <div className="font-mono text-[10px] text-sky-300/80">
          Selected: <strong className="text-white">{selected.pl_name}</strong>
        </div>
      </div>

      {/* PLANET VIEW (3D Hero + Compact Scientific Telemetry) */}
      {mode === 'planet' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-7 overflow-hidden">
            <div className="relative h-[470px] w-full bg-[#02040a]">
              <SpaceCanvas cameraPosition={[0, 1.15, 5.6]} fov={40} enableBloom={selected.planet_class === 'Hot Jupiter'}>
                <ambientLight intensity={0.28} color="#b8d0ff" />
                <directionalLight position={[12, 5, 10]} intensity={2.2} color={starColor} />
                <Starfield radius={120} countMultiplier={0.6} drift={false} />
                <ExoplanetRenderer planet={selected} radius={selected.planet_class === 'Gas Giant' || selected.planet_class === 'Hot Jupiter' ? 1.85 : 1.75} />
                <OrbitControls enablePan={false} minDistance={3.1} maxDistance={11} />
              </SpaceCanvas>

              <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2 max-w-[90%]">
                <DataBadge provenance="SIMULATED" />
                <span className="rounded border border-amber-400/30 bg-[#0c0802]/85 px-2 py-0.5 font-mono text-[10px] text-amber-200 flex items-center gap-1">
                  <Info className="h-3 w-3 shrink-0" />
                  Artist-inspired procedural visualization — NOT a telescope image
                </span>
              </div>

              <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between font-mono text-[10px] text-slate-300">
                <span className="rounded bg-black/65 px-2 py-0.5 border border-sky-400/15">
                  Class: {selected.planet_class} · Host Star: {selected.st_teff ? `${Math.round(selected.st_teff)} K` : 'Unknown'}
                </span>
                <span className="hidden sm:inline text-slate-400">Drag to rotate · Scroll to zoom</span>
              </div>
            </div>
          </Card>

          <div className="lg:col-span-5 space-y-3">
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="default" className="mb-1.5">{selected.planet_class}</Badge>
                    <CardTitle className="text-2xl">{selected.pl_name}</CardTitle>
                    <p className="font-mono text-xs text-sky-300">
                      Host Star: {selected.hostname} · Discovered: {selected.disc_year ?? 'Unknown'}
                    </p>
                  </div>
                  <PlanetThumbnail planet={selected} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                    <div className="text-[9px] text-slate-500 uppercase">Discovery Method</div>
                    <div className="text-slate-100 mt-0.5 truncate">{selected.discoverymethod || 'Not Available'}</div>
                  </div>
                  <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                    <div className="text-[9px] text-slate-500 uppercase">Distance</div>
                    <div className="text-cyan-300 mt-0.5">{formatMaybeValue(selected.distance_ly, 'ly', 1)}</div>
                  </div>
                  <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                    <div className="text-[9px] text-slate-500 uppercase">Radius (R⊕)</div>
                    <div className="text-slate-100 mt-0.5">
                      {formatMaybeValue(selected.pl_rade, 'R⊕', 2, selected.pl_radeerr1, selected.pl_radeerr2)}
                    </div>
                  </div>
                  <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                    <div className="text-[9px] text-slate-500 uppercase">Mass (M⊕)</div>
                    <div className="text-slate-100 mt-0.5">
                      {formatMaybeValue(selected.pl_bmasse, 'M⊕', 2, selected.pl_bmasseerr1, selected.pl_bmasseerr2)}
                    </div>
                  </div>
                  <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                    <div className="text-[9px] text-slate-500 uppercase">Orbital Period</div>
                    <div className="text-slate-100 mt-0.5">{formatMaybeValue(selected.pl_orbper, 'days', 2)}</div>
                  </div>
                  <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                    <div className="text-[9px] text-slate-500 uppercase">Semi-Major Axis</div>
                    <div className="text-slate-100 mt-0.5">{formatMaybeValue(selected.pl_orbsmax, 'AU', 4)}</div>
                  </div>
                  <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                    <div className="text-[9px] text-slate-500 uppercase">Eccentricity</div>
                    <div className="text-slate-100 mt-0.5">{formatMaybeValue(selected.pl_orbeccen, '', 3)}</div>
                  </div>
                  <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                    <div className="text-[9px] text-slate-500 uppercase">Equilibrium Temp</div>
                    <div className="text-amber-200 mt-0.5">{formatMaybeValue(selected.pl_eqt, 'K', 0)}</div>
                  </div>
                  <div className="col-span-2 rounded bg-slate-900/70 p-2 border border-sky-400/10 flex justify-between">
                    <span className="text-slate-500 uppercase text-[9px]">Est. Surface Gravity (g = GM/R²)</span>
                    <span className="text-sky-200">
                      {estGravity !== null ? `${estGravity.toFixed(2)} m/s² (Estimate)` : 'Not Available'}
                    </span>
                  </div>
                </div>

                {/* Host star card */}
                <div className="rounded-md border border-amber-400/20 bg-amber-500/5 p-2.5 font-mono text-[10px] space-y-1">
                  <div className="flex items-center justify-between text-amber-200 font-semibold">
                    <span>Host Star: {selected.hostname}</span>
                    <span className="h-2.5 w-2.5 rounded-full border border-white/30" style={{ background: starColor }} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-slate-300 pt-1">
                    <div>Temp: {formatMaybeValue(selected.st_teff, 'K', 0)}</div>
                    <div>Mass: {formatMaybeValue(selected.st_mass, 'M☉', 2)}</div>
                    <div>Radius: {formatMaybeValue(selected.st_rad, 'R☉', 2)}</div>
                  </div>
                  <div className="text-slate-400">
                    Luminosity: {formatMaybeValue(selected.st_lum_solar, 'L☉', 4)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-[10px] text-slate-500 truncate max-w-[65%]">
                    Facility: {selected.disc_facility || 'Not Available'}
                  </span>
                  <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => navigate('/assistant')}>
                    <Sparkles className="h-3.5 w-3.5" /> Ask Cosmo AI
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Quick selector strip */}
            <div className="flex flex-wrap gap-1.5">
              {OFFLINE_EXOPLANETS.slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelected(p)}
                  className={`rounded px-2 py-1 font-mono text-[10px] border transition-colors ${
                    selected.pl_name === p.pl_name ? 'border-sky-400 bg-sky-500/20 text-white' : 'border-sky-400/12 bg-slate-900/50 text-slate-400 hover:text-white'
                  }`}
                >
                  {p.pl_name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DISCOVER MODE (Searchable, Filterable, Paginated NASA Catalog) */}
      {mode === 'discover' && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-3.5 flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search planet, host star, or method..."
                  className="pl-8 h-9 text-xs"
                />
              </div>

              <select
                value={method}
                onChange={(e) => { setMethod(e.target.value); setPage(1); }}
                aria-label="Filter by discovery method"
                className="h-9 rounded-md border border-sky-400/20 bg-slate-950/70 px-2.5 text-xs text-slate-100 focus-ring"
              >
                <option value="All">All Methods</option>
                {data.methods.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>

              <select
                value={planetClass}
                onChange={(e) => { setPlanetClass(e.target.value); setPage(1); }}
                aria-label="Filter by planet class"
                className="h-9 rounded-md border border-sky-400/20 bg-slate-950/70 px-2.5 text-xs text-slate-100 focus-ring"
              >
                <option value="All">All Classes</option>
                {data.classes.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                value={`${sortBy}:${sortDir}`}
                onChange={(e) => {
                  const [sb, sd] = e.target.value.split(':');
                  setSortBy(sb);
                  setSortDir((sd as 'asc' | 'desc') || 'desc');
                  setPage(1);
                }}
                aria-label="Sort exoplanets"
                className="h-9 rounded-md border border-sky-400/20 bg-slate-950/70 px-2.5 text-xs text-slate-100 focus-ring"
              >
                <option value="disc_year:desc">Newest First</option>
                <option value="disc_year:asc">Oldest First</option>
                <option value="distance_ly:asc">Closest First</option>
                <option value="pl_rade:asc">Smallest Radius</option>
                <option value="pl_rade:desc">Largest Radius</option>
                <option value="pl_bmasse:desc">Most Massive</option>
                <option value="pl_eqt:desc">Hottest First</option>
              </select>
            </CardContent>
          </Card>

          {loading ? (
            <div className="glass-panel rounded-lg p-12 text-center font-mono text-xs text-sky-300">
              Loading NASA Exoplanet Archive records...
            </div>
          ) : data.items.length === 0 ? (
            <div className="glass-panel rounded-lg p-12 text-center text-xs text-slate-400">
              No confirmed exoplanets match those filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((planet) => (
                <button
                  key={planet.id}
                  type="button"
                  onClick={() => {
                    setSelected(planet);
                    setMode('planet');
                  }}
                  className="glass-panel glass-hover rounded-lg p-3.5 text-left transition-all focus-ring flex items-start gap-3"
                >
                  <PlanetThumbnail planet={planet} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-white truncate">{planet.pl_name}</span>
                      <span className="font-mono text-[10px] text-slate-400">{planet.disc_year ?? '—'}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="default" className="text-[9px] py-0">{planet.planet_class}</Badge>
                      <span className="font-mono text-[9px] text-sky-300/75 truncate">{planet.discoverymethod || 'Unknown'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1 pt-1 font-mono text-[10px] text-slate-300">
                      <span>R: {planet.pl_rade != null ? `${planet.pl_rade.toFixed(2)} R⊕` : 'N/A'}</span>
                      <span>D: {planet.distance_ly != null ? `${planet.distance_ly.toFixed(0)} ly` : 'N/A'}</span>
                      <span>P: {planet.pl_orbper != null ? `${planet.pl_orbper.toFixed(1)} d` : 'N/A'}</span>
                      <span>T: {planet.pl_eqt != null ? `${Math.round(planet.pl_eqt)} K` : 'N/A'}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2 font-mono text-xs text-slate-400">
            <span>
              Page {data.page} / {totalPages} ({data.filtered_total.toLocaleString()} matching)
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <Button size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
