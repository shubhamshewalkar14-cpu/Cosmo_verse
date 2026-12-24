import React, { useState } from 'react';
import { Calendar, Eye, Info } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataBadge } from '@/components/shared/DataBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { COSMIC_EVENTS } from '@/data/events';
import type { CosmicEvent } from '@/types/astronomy';

const EVENT_FILTERS: Array<{ id: 'all' | CosmicEvent['category']; label: string }> = [
  { id: 'all', label: 'All Events' },
  { id: 'meteor-shower', label: 'Meteor Showers' },
  { id: 'solar-eclipse', label: 'Solar Eclipses' },
  { id: 'lunar-eclipse', label: 'Lunar Eclipses' },
  { id: 'conjunction', label: 'Conjunctions' },
  { id: 'supermoon', label: 'Supermoons' },
  { id: 'neo', label: 'Near-Earth Objects' },
  { id: 'solstice-equinox', label: 'Solstices & Equinoxes' },
];

export default function CosmicEventsPage() {
  const [filter, setFilter] = useState<'all' | CosmicEvent['category']>('all');

  const events = COSMIC_EVENTS.filter((e) => filter === 'all' || e.category === filter);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Cosmic Events Calendar"
        subtitle="Verified recurring astronomical cycles, documented historical eclipses, and JPL-tracked asteroid encounters."
        provenance="HISTORICAL"
        source="NASA GSFC Eclipse Reference · IMO · NASA JPL CNEOS · US Naval Observatory"
      />

      <div className="glass-panel rounded-md border border-amber-400/20 bg-amber-500/5 p-3 flex items-start gap-2.5 text-xs text-amber-100/90">
        <Info className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" />
        <span>
          CosmoVerse never fabricates unverified future events or location-specific visibility claims. Annual meteor shower windows are approximate; consult local planetarium charts or NASA GSFC ephemerides for exact UTC instants and weather conditions.
        </span>
      </div>

      {/* Category Filters */}
      <div className="flex flex-wrap gap-1.5">
        {EVENT_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-md px-3 py-1.5 font-mono text-xs border transition-colors ${
              filter === f.id
                ? 'border-sky-400 bg-sky-500/20 text-white'
                : 'border-sky-400/15 bg-slate-900/50 text-slate-300 hover:border-sky-400/40'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Events Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {events.map((ev) => (
          <Card key={ev.id} className="glass-hover">
            <CardHeader className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                  {ev.category.replace('-', ' ')}
                </span>
                <DataBadge provenance={ev.provenance} />
              </div>
              <CardTitle className="text-lg">{ev.title}</CardTitle>
              <div className="flex items-center gap-1.5 font-mono text-xs text-amber-200">
                <Calendar className="h-3.5 w-3.5" />
                {ev.dateLabel}
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-slate-300 leading-relaxed">{ev.summary}</p>
              {(ev.recurrence || ev.peakRate) && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 font-mono text-[10px]">
                  {ev.recurrence && (
                    <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                      <div className="text-slate-500 uppercase">Window / Cycle</div>
                      <div className="text-slate-200 mt-0.5">{ev.recurrence}</div>
                    </div>
                  )}
                  {ev.peakRate && (
                    <div className="rounded bg-slate-900/70 p-2 border border-sky-400/10">
                      <div className="text-slate-500 uppercase">Typical Peak Rate</div>
                      <div className="text-cyan-300 mt-0.5">{ev.peakRate}</div>
                    </div>
                  )}
                </div>
              )}
              <div className="rounded bg-slate-950/60 border border-sky-400/10 p-2.5 flex items-start gap-2 text-[11px] text-slate-400">
                <Eye className="h-3.5 w-3.5 shrink-0 text-sky-400 mt-0.5" />
                <span>{ev.viewingNotes}</span>
              </div>
              <div className="font-mono text-[10px] text-slate-500">Source: {ev.source}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
