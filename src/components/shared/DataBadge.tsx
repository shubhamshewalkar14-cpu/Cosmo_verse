import React from 'react';
import { Badge } from '@/components/ui/badge';
import type { DataProvenance } from '@/types/astronomy';

const PROVENANCE_CONFIG: Record<DataProvenance, { variant: 'live' | 'cached' | 'historical' | 'simulated' | 'estimate'; label: string }> = {
  LIVE: { variant: 'live', label: '● Live' },
  OFFLINE: { variant: 'cached', label: 'Offline dataset' },
  CACHED: { variant: 'cached', label: 'Cached data' },
  HISTORICAL: { variant: 'historical', label: 'Historical' },
  SIMULATED: { variant: 'simulated', label: 'Simulated' },
  ESTIMATE: { variant: 'estimate', label: 'Estimate' },
};

export function DataBadge({ provenance, className }: { provenance: DataProvenance; className?: string }) {
  const cfg = PROVENANCE_CONFIG[provenance];
  return (
    <Badge variant={cfg.variant} className={className}>
      {cfg.label}
    </Badge>
  );
}
