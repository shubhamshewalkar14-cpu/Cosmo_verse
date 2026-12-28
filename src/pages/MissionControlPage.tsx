import { Link } from 'react-router-dom';
import { useNavigation } from '@/store/useNavigation';
import { MAP_PATH } from '@/components/layout/Sidebar';
import { useBackend } from '@/lib/backend';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Orbit,
  Atom,
  CircleDot,
  Satellite,
  Sparkles,
  Bot,
  Rocket,
  Bookmark,
  Clock,
  ExternalLink,
  AlertCircle,
  ArrowRight,
  Compass,
} from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataBadge } from '@/components/shared/DataBadge';
import { StatCard } from '@/components/shared/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { fetchApod, fetchNeoData, fetchSpaceNews } from '@/lib/apiClient';
import type { ApodResponse } from '@/types/api';
import type { NeoRecord, SpaceNewsItem } from '@/types/astronomy';
import { SOLAR_SYSTEM_DATA } from '@/data/planets';
import { COSMIC_EVENTS } from '@/data/events';
import { SPACE_MISSIONS } from '@/data/missions';
import { GUIDED_TOUR_STEPS, ACHIEVEMENTS } from '@/data/quizzes';
import { useExplorerStore } from '@/store/useExplorerStore';
import { useProgressStore } from '@/store/useProgressStore';

export default function MissionControlPage() {
  const dismissed = useNavigation(s => s.dismissed);
  const recovery = useBackend(s => s.recovery);
  const navigate = useNavigate();
  const [missingImage, setMissingImage] = useState('');
  const [apod, setApod] = useState<ApodResponse | null>(null);
  const [neo, setNeo] = useState<{ items: NeoRecord[]; provenance: 'LIVE' | 'CACHED' | 'HISTORICAL' | 'OFFLINE'; source: string }>({
    items: [],
    provenance: 'HISTORICAL',
    source: 'Loading...',
  });
  const [news, setNews] = useState<SpaceNewsItem[]>([]);
  const recentObjects = useExplorerStore((s) => s.recentObjects);
  const savedObjects = useExplorerStore((s) => s.savedObjects);
  const discoveredBodies = useProgressStore((s) => s.discoveredBodies);
  const unlockedAchievements = useProgressStore((s) => s.unlockedAchievements);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetchApod(signal).then(value => !signal.aborted && setApod(value));
    fetchNeoData(signal).then(value => !signal.aborted && setNeo(value));
    fetchSpaceNews().then(setNews);
    return () => controller.abort();
  }, [recovery]);

  const featuredPlanet = SOLAR_SYSTEM_DATA.find((b) => b.id === 'saturn')!;
  const featuredMissions = SPACE_MISSIONS.filter((m) => ['chandrayaan-3', 'jwst', 'aditya-l1'].includes(m.id));
  const highlightedEvents = COSMIC_EVENTS.slice(0, 4);

  const quickLaunch = [
    { label: 'Solar System', route: '/solar-system', icon: Orbit, color: 'text-sky-300' },
    { label: 'Gravity Sandbox', route: '/gravity-sandbox', icon: Atom, color: 'text-indigo-300' },
    { label: 'Black Hole Sim', route: '/black-hole', icon: CircleDot, color: 'text-amber-300' },
    { label: 'Satellite Tracker', route: '/satellites', icon: Satellite, color: 'text-emerald-300' },
    { label: 'Galaxy Explorer', route: '/galaxy', icon: Sparkles, color: 'text-purple-300' },
    { label: 'Cosmo AI', route: '/assistant', icon: Bot, color: 'text-cyan-300' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Mission Control"
        subtitle="Central command overview with transparent live vs. cached/historical astronomical provenance."
        source="NASA APOD/NeoWs (via backend when online) · JPL · ISRO · Bundled Reference Catalog"
        actions={
          <Button size="sm" variant="cyber" onClick={() => navigate('/solar-system')}>
            <Orbit className="h-3.5 w-3.5" /> Open 3D Solar System
          </Button>
        }
      />

      {!dismissed && <section aria-label="Start Your Journey" className="rounded-lg border border-sky-400/20 bg-sky-950/30 px-4 py-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold">Start Your Journey</h2>
          <button className="focus-ring text-xs text-slate-400 hover:text-white" onClick={useNavigation.getState().dismiss}>Dismiss</button>
        </div>
        <ol className="mt-2 flex flex-wrap gap-x-8 gap-y-2 text-sm text-sky-200 [&_a:hover]:underline">
          <li>01 · <Link to="/solar-system">Explore the Solar System</Link></li>
          <li>02 · <Link to="/planets?body=earth">Visit Earth</Link> → <Link to={MAP_PATH}>Open Earth Map</Link></li>
          <li>03 · <Link to="/exoplanets">Discover an exoplanet</Link> or <Link to="/black-hole">visit a black hole</Link></li>
        </ol>
      </section>}

      {/* Quick Launch & Telemetry */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Bodies Discovered"
          value={`${discoveredBodies.length} / ${SOLAR_SYSTEM_DATA.length}`}
          sublabel="Solar System catalog"
          accent="text-sky-300"
        />
        <StatCard
          label="Achievements"
          value={`${unlockedAchievements.length} / ${ACHIEVEMENTS.length}`}
          sublabel="Exploration milestones"
          accent="text-amber-300"
        />
        <StatCard
          label="Tracked Missions"
          value={`${SPACE_MISSIONS.length}`}
          sublabel="NASA, ESA, ISRO & Partners"
          accent="text-emerald-300"
        />
        <StatCard
          label="Saved Objects"
          value={`${savedObjects.length}`}
          sublabel="Pinned to workspace"
          accent="text-indigo-300"
        />
      </div>

      {/* Quick Launch Buttons */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {quickLaunch.map((q) => {
          const Icon = q.icon;
          return (
            <button
              key={q.label}
              type="button"
              onClick={() => navigate(q.route)}
              className="glass-panel glass-hover flex items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-xs font-medium text-slate-200 focus-ring"
            >
              <Icon className={`h-4 w-4 shrink-0 ${q.color}`} />
              <span className="truncate">{q.label}</span>
            </button>
          );
        })}
      </div>

      {/* Primary Grid: APOD + Featured Planet */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* NASA APOD */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                NASA Astronomy Picture of the Day
                {apod && <DataBadge provenance={apod.provenance} />}
              </CardTitle>
              <p className="mt-1 font-mono text-[10px] text-slate-400">
                {apod ? `${apod.date} · Source: ${apod.source}` : 'Fetching APOD...'}
              </p>
            </div>
          </CardHeader>
          <CardContent>
            {apod?.url && apod.media_type === 'image' ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
                <div className="md:col-span-2 overflow-hidden rounded-md border border-sky-400/20 bg-black">
                  {missingImage === apod.url ? (
                    <button className="p-5 text-sm text-sky-300" onClick={() => setMissingImage('')}>
                      Image unavailable · Retry
                    </button>
                  ) : <img src={apod.url} alt={apod.title} onError={() => setMissingImage(apod.url)} className="h-48 w-full object-cover md:h-full" />}
                </div>
                <div className="md:col-span-3 flex flex-col justify-between">
                  <div>
                    <h4 className="font-display text-base font-semibold text-white">{apod.title}</h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300 line-clamp-6">{apod.explanation}</p>
                  </div>
                  {apod.copyright && (
                    <p className="mt-3 font-mono text-[10px] text-slate-500">Credit: {apod.copyright}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-amber-400/20 bg-amber-500/5 p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 shrink-0 text-amber-300 mt-0.5" />
                  <div>
                    <h4 className="font-display text-sm font-semibold text-amber-200">
                      {apod?.title || 'Connecting to NASA APOD'}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {apod?.explanation ||
                        'Checking the CosmoVerse FastAPI backend for NASA’s live Astronomy Picture of the Day feed.'}
                    </p>
                    <p className="mt-2 font-mono text-[10px] text-slate-500">
                      Timestamp: {apod ? new Date(apod.fetched_at).toLocaleString() : '—'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Featured Planet */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Featured World</CardTitle>
              <DataBadge provenance="HISTORICAL" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <div
                className="h-12 w-12 shrink-0 rounded-full border border-amber-200/40 shadow-lg"
                style={{
                  background: `radial-gradient(circle at 35% 35%, #fef3c7, ${featuredPlanet.color}, #5c4d35)`,
                }}
              />
              <div>
                <div className="font-display text-lg font-semibold text-white">{featuredPlanet.name}</div>
                <div className="text-xs text-slate-400">{featuredPlanet.subtitle}</div>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">{featuredPlanet.description}</p>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="rounded bg-slate-900/70 p-2">
                <div className="text-[9px] text-slate-500 uppercase">Diameter</div>
                <div className="text-slate-100">{featuredPlanet.diameterKm.toLocaleString()} km</div>
              </div>
              <div className="rounded bg-slate-900/70 p-2">
                <div className="text-[9px] text-slate-500 uppercase">Known Moons</div>
                <div className="text-slate-100">{featuredPlanet.knownMoons}</div>
              </div>
            </div>
            <Button size="sm" variant="outline" className="w-full" onClick={() => navigate('/planets?body=saturn')}>
              Inspect {featuredPlanet.name} <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Near-Earth Objects & Cosmic Events */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Near-Earth Objects (NEO)</CardTitle>
              <p className="mt-0.5 font-mono text-[10px] text-slate-500">{neo.source}</p>
            </div>
            {neo.items.length > 0 && <DataBadge provenance={neo.provenance} />}
          </CardHeader>
          <CardContent className="space-y-2">
            {neo.items.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-sky-400/10 bg-slate-900/50 px-3 py-2 text-xs"
              >
                <div>
                  <div className="font-medium text-slate-100 flex items-center gap-2">
                    {item.name}
                    {item.isPotentiallyHazardous && <Badge variant="warning">PHA</Badge>}
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">
                    Approach: {item.closeApproachDate} · Ø {item.estimatedDiameterMeters.min}–{item.estimatedDiameterMeters.max} m
                  </div>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <div className="text-sky-300">{item.relativeVelocityKms.toFixed(2)} km/s</div>
                  <div className="text-[10px] text-slate-500">{Math.round(item.missDistanceKm).toLocaleString()} km miss</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Documented Astronomical Events</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => navigate('/events')}>
              All Events <ArrowRight className="h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {highlightedEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-md border border-sky-400/10 bg-slate-900/50 px-3 py-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-100">{ev.title}</span>
                  <DataBadge provenance={ev.provenance} />
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-sky-300/80">{ev.dateLabel}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Space News + Featured Missions + Recent/Saved */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Space Briefings</span>
              <DataBadge provenance="HISTORICAL" />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {news.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-md border border-sky-400/10 bg-slate-900/50 p-2.5 hover:border-sky-400/35 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-sky-300/80">
                  <span>{item.agency}</span>
                  <ExternalLink className="h-3 w-3" />
                </div>
                <div className="mt-1 text-xs font-medium text-slate-100">{item.title}</div>
                <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{item.summary}</p>
              </a>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-1.5">
              <Rocket className="h-4 w-4 text-sky-300" />
              Featured Missions
            </CardTitle>
            <Button size="sm" variant="ghost" onClick={() => navigate('/missions')}>
              More
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {featuredMissions.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => navigate(`/missions?id=${m.id}`)}
                className="w-full rounded-md border border-sky-400/10 bg-slate-900/50 p-2.5 text-left hover:border-sky-400/35 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">{m.name}</span>
                  <Badge variant={m.isIsro ? 'cached' : 'default'}>{m.agency}</Badge>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">{m.destination}</div>
                <div className="mt-1 font-mono text-[10px] text-emerald-300/80">{m.status}</div>
              </button>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-sky-300" />
                Recently Explored
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {recentObjects.slice(0, 4).map((obj) => (
                <button
                  key={obj.id}
                  type="button"
                  onClick={() => navigate(obj.route)}
                  className="flex w-full items-center justify-between rounded bg-slate-900/50 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-sky-500/10"
                >
                  <span>{obj.name}</span>
                  <span className="font-mono text-[10px] text-slate-500">{obj.kind}</span>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <Bookmark className="h-4 w-4 text-amber-300" />
                Saved Celestial Objects
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {savedObjects.length === 0 ? (
                <p className="text-xs text-slate-500">Pin objects in Planet Explorer to see them here.</p>
              ) : (
                savedObjects.slice(0, 4).map((obj) => (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() => navigate(obj.route)}
                    className="flex w-full items-center justify-between rounded bg-slate-900/50 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-sky-500/10"
                  >
                    <span>{obj.name}</span>
                    <span className="font-mono text-[10px] text-amber-300/80">{obj.kind}</span>
                  </button>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Guided Tour Strip */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-cyan-300" />
            Interactive Guided Tour
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {GUIDED_TOUR_STEPS.map((step, i) => (
              <button
                key={step.id}
                type="button"
                onClick={() => navigate(step.route)}
                className="rounded-md border border-sky-400/15 bg-slate-900/50 p-3 text-left hover:border-sky-400/40 transition-colors"
              >
                <div className="font-mono text-[10px] text-cyan-300">STEP 0{i + 1}</div>
                <div className="mt-1 text-xs font-semibold text-white">{step.title}</div>
                <p className="mt-1 text-[11px] text-slate-400">{step.description}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
