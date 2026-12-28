import { loadModule } from '@/components/layout/Recovery';
import React, { Suspense, lazy, useRef, useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Bookmark, Sparkles, Map as MapIcon, Globe } from 'lucide-react';
import { LoadingScreen } from '@/components/layout/LoadingScreen';

const EarthMapExplorer = loadModule(() => import('@/components/earth/EarthMapExplorer'), 'Loading CesiumJS 3D Earth Map…');
import type { LightingMode } from '@/components/three/PlanetMesh';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { SOLAR_SYSTEM_DATA, getBodyById } from '@/data/planets';
import { useExplorerStore } from '@/store/useExplorerStore';
import { useProgressStore } from '@/store/useProgressStore';

export default function PlanetExplorerPage() {
  // New lazy wrapper on route remount so Retry can recover a failed download.
  const [PlanetDetails] = useState(() => lazy(() => import('./PlanetDetails')));
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const bodyParam = params.get('body') || 'earth';
  const earthViewMode = bodyParam === 'earth' && params.get('mode') === 'map' ? 'map' : 'planet';
  const planetCamera = useRef<[number, number, number]>([0, 1.3, 6.2]);
  const [compareId, setCompareId] = useState('mars');
  const [earthWeight, setEarthWeight] = useState(70);
  const [lightingMode, setLightingMode] = useState<LightingMode>('daylight');

  const setSelectedBodyId = useExplorerStore((s) => s.setSelectedBodyId);
  const toggleSavedObject = useExplorerStore((s) => s.toggleSavedObject);
  const recordDiscovery = useProgressStore((s) => s.recordDiscovery);

  const body = getBodyById(bodyParam);
  const isSaved = useExplorerStore((s) => s.isSaved(body.id));

  useEffect(() => {
    setSelectedBodyId(body.id, body.name, body.type === 'star' ? 'Star' : 'Planet', `/planets?body=${body.id}`);
    recordDiscovery(body.id);
  }, [body.id, body.name, body.type, setSelectedBodyId, recordDiscovery]);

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
          <EarthMapExplorer />
        </Suspense>
      ) : (
        <Suspense fallback={<LoadingScreen label="Preparing planet and charts…" />}>
          <PlanetDetails {...{body, planetCamera, lightingMode, setLightingMode, compareId, setCompareId, earthWeight, setEarthWeight}} />
        </Suspense>
      )}
    </div>
  );
}
