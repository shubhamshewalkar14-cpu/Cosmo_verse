import React from 'react';

export function LoadingScreen({ label = 'Initializing CosmoVerse...' }: { label?: string }) {
  return (
    <div role="status" className="flex h-full min-h-[320px] w-full flex-col items-center justify-center bg-[#03050a] text-slate-200">
      <div className="relative h-16 w-16">
        <svg viewBox="0 0 64 64" className="h-full w-full animate-spin-slow">
          <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(56,189,248,0.18)" strokeWidth="1.5" strokeDasharray="6 4" />
          <ellipse cx="32" cy="32" rx="26" ry="10" fill="none" stroke="rgba(34,211,238,0.55)" strokeWidth="1.5" transform="rotate(-24 32 32)" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-3 w-3 rounded-full bg-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.9)] animate-pulse" />
        </div>
      </div>
      <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-sky-300/80">{label}</p>
    </div>
  );
}
