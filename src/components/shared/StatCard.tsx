import React from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string;
  sublabel?: string;
  accent?: string;
  className?: string;
}

export function StatCard({ label, value, sublabel, accent = 'text-sky-300', className }: StatCardProps) {
  return (
    <div className={cn('glass-panel rounded-md p-3 border border-sky-400/12', className)}>
      <div className="hud-label">{label}</div>
      <div className={cn('mt-1 font-display text-lg font-semibold tabular-nums', accent)}>{value}</div>
      {sublabel && <div className="mt-0.5 text-[11px] text-slate-400">{sublabel}</div>}
    </div>
  );
}
