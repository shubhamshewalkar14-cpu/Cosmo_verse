import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider border',
  {
    variants: {
      variant: {
        default: 'bg-sky-500/15 text-sky-200 border-sky-400/25',
        live: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
        cached: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
        historical: 'bg-slate-500/15 text-slate-300 border-slate-400/25',
        simulated: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/30',
        estimate: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30',
        warning: 'bg-rose-500/15 text-rose-200 border-rose-400/30',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
