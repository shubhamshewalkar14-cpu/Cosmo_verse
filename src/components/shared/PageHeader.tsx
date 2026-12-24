import React from 'react';
import { DataBadge } from '@/components/shared/DataBadge';
import type { DataProvenance } from '@/types/astronomy';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  provenance?: DataProvenance;
  source?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, provenance, source, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-400/12 pb-3 mb-4">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-xl md:text-2xl font-semibold tracking-tight text-slate-50">
            {title}
          </h1>
          {provenance && <DataBadge provenance={provenance} />}
        </div>
        <p className="mt-1 text-xs md:text-sm text-slate-400 max-w-3xl">{subtitle}</p>
        {source && <p className="mt-0.5 font-mono text-[10px] text-slate-500">Source: {source}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
