import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Rocket, CheckCircle2, Sparkles, MapPin } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DataBadge } from '@/components/shared/DataBadge';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { MissionTrajectoryScene } from '@/components/three/MissionTrajectoryScene';
import { SPACE_MISSIONS } from '@/data/missions';
import { useExplorerStore } from '@/store/useExplorerStore';

export default function SpaceMissionsPage() {
  const [params, setParams] = useSearchParams();
  const [agencyFilter, setAgencyFilter] = useState<'all' | 'isro' | 'nasa' | 'international'>('all');
  const selectedId = params.get('id') || 'chandrayaan-3';
  const setContextLabel = useExplorerStore((s) => s.setContextLabel);

  const filtered = SPACE_MISSIONS.filter((m) => {
    if (agencyFilter === 'isro') return m.isIsro;
    if (agencyFilter === 'nasa') return m.agency.includes('NASA') && !m.agency.includes('ESA');
    if (agencyFilter === 'international') return m.agency.includes('ESA') || m.country === 'International';
    return true;
  }).sort((a, b) => a.launchDate.localeCompare(b.launchDate));

  const mission = SPACE_MISSIONS.find((m) => m.id === selectedId) || SPACE_MISSIONS[0];

  useEffect(() => {
    setContextLabel(mission.name);
  }, [mission.name, setContextLabel]);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Space Mission Explorer"
        subtitle="Historical timeline and educational 3D trajectory visualizations covering NASA, ESA, JPL, and ISRO deep-space milestones."
        provenance="HISTORICAL"
        source="NASA History Office · JPL · ESA · ISRO Official Mission Archives"
      />

      {/* Agency Filter */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All Missions' },
          { id: 'isro', label: 'ISRO (India)' },
          { id: 'nasa', label: 'NASA / JPL' },
          { id: 'international', label: 'International' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setAgencyFilter(f.id as typeof agencyFilter)}
            className={`rounded-md px-3 py-1.5 font-mono text-xs border transition-colors ${
              agencyFilter === f.id
                ? 'border-sky-400 bg-sky-500/20 text-white'
                : 'border-sky-400/15 bg-slate-900/50 text-slate-300 hover:border-sky-400/40'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Main Grid: Timeline + Mission Detail */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Timeline List */}
        <Card className="lg:col-span-4 max-h-[680px] overflow-y-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Rocket className="h-4 w-4 text-sky-300" />
              Chronological Timeline
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {filtered.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setParams({ id: m.id })}
                className={`w-full rounded-md border p-3 text-left transition-all ${
                  mission.id === m.id
                    ? 'border-sky-400 bg-sky-500/15'
                    : 'border-sky-400/10 bg-slate-900/40 hover:border-sky-400/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-sky-300">{m.launchDate}</span>
                  <Badge variant={m.isIsro ? 'cached' : 'default'}>{m.agency}</Badge>
                </div>
                <div className="mt-1 font-display text-sm font-semibold text-white">{m.name}</div>
                <div className="mt-0.5 text-[11px] text-slate-400 truncate">{m.destination}</div>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Detailed Mission & 3D Trajectory */}
        <div className="lg:col-span-8 space-y-4">
          <Card className="overflow-hidden">
            <div className="relative h-[270px] w-full bg-[#02040a]">
              <SpaceCanvas cameraPosition={[0, 5.2, 11.2]} fov={42} enableBloom={false}>
                <MissionTrajectoryScene mission={mission} />
              </SpaceCanvas>
              <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-2">
                <DataBadge provenance="SIMULATED" />
                <span className="font-mono text-[10px] text-slate-300 bg-[#050a14]/80 px-2 py-0.5 rounded border border-sky-400/20">
                  Educational Trajectory Diagram
                </span>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant={mission.isIsro ? 'cached' : 'default'}>{mission.agency}</Badge>
                    <span className="font-mono text-[10px] text-slate-400">Launched {mission.launchDate}</span>
                  </div>
                  <CardTitle className="mt-2 text-2xl">{mission.name}</CardTitle>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-sky-300">
                    <MapPin className="h-3.5 w-3.5" /> {mission.destination}
                  </p>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <div className="text-emerald-300">{mission.status}</div>
                  <div className="text-[9px] text-slate-500">Ref: {mission.statusSourceDate}</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <p className="text-sm text-slate-300 leading-relaxed">{mission.summary}</p>
              <div className="rounded bg-slate-900/70 p-2.5 border border-sky-400/10 font-mono text-[11px]">
                <span className="text-slate-500">Spacecraft:</span> <span className="text-slate-100">{mission.spacecraft}</span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <h4 className="hud-label mb-2">Objectives</h4>
                  <ul className="space-y-1.5 text-slate-300">
                    {mission.objectives.map((o, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-sky-400">•</span>
                        <span>{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="hud-label mb-2">Key Achievements</h4>
                  <ul className="space-y-1.5 text-slate-300">
                    {mission.achievements.map((a, i) => (
                      <li key={i} className="flex gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400 mt-0.5" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <h4 className="hud-label mb-2">Scientific Discoveries</h4>
                <div className="space-y-1.5">
                  {mission.discoveries.map((d, i) => (
                    <div key={i} className="flex items-start gap-2 rounded bg-indigo-500/8 border border-indigo-400/15 p-2 text-indigo-100">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-300 mt-0.5" />
                      <span>{d}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="hud-label mb-2">Mission Milestones</h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {mission.milestones.map((ms) => (
                    <div key={ms.title} className="rounded bg-slate-900/60 border border-sky-400/10 p-2.5">
                      <div className="font-mono text-[10px] text-sky-300">{ms.date}</div>
                      <div className="mt-0.5 font-semibold text-white">{ms.title}</div>
                      <div className="mt-1 text-[11px] text-slate-400">{ms.detail}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="font-mono text-[10px] text-slate-500 border-t border-sky-400/10 pt-2">
                Source: {mission.source}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
