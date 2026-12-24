import React, { useId, useState } from 'react';
import { ChevronUp } from 'lucide-react';

interface PanelProps {
  label: string;
  children: React.ReactNode;
  onOpen?: () => void;
}

export function HudPanel({ children }: PanelProps) {
  return <>{children}</>;
}

/** Desktop overlays and compact bottom sheets share the same controls and state. */
export function SimulationHud({ children }: { children: React.ReactElement<PanelProps>[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const id = useId();
  return (
    <div className="simulation-hud" onKeyDown={e => {
      if (e.key === 'Escape') setOpen(null);
    }}>
      <div className="simulation-tabs glass-panel-strong rounded-xl p-1">
        {children.map(({ props: { label, onOpen } }, index) => (
          <button type="button" key={label} aria-expanded={open === label} aria-controls={id + index}
            className="focus-ring flex flex-1 items-center justify-center gap-1 rounded-lg text-xs font-medium text-sky-100 aria-expanded:bg-sky-400 aria-expanded:text-slate-950"
            onClick={() => {
              if (open !== label) onOpen?.();
              setOpen(open === label ? null : label);
            }}>
            {label}
            <ChevronUp aria-hidden className={open === label ? 'h-3 w-3 rotate-180' : 'h-3 w-3'} />
          </button>
        ))}
      </div>
      {children.map((child, index) => (
        <div key={child.props.label} id={id + index} className="simulation-sheet"
          data-open={open === child.props.label}>{child}</div>
      ))}
    </div>
  );
}
