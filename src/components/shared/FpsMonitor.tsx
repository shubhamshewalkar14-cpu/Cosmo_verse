import React, { useEffect, useState } from 'react';

export function FpsMonitor({ enabled }: { enabled: boolean }) {
  const [stats, setStats] = useState({ fps: 0, frameMs: 0 });

  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    let frames = 0;
    let last = performance.now();

    const loop = (now: number) => {
      frames++;
      const elapsed = now - last;
      if (elapsed >= 500) {
        const fps = Math.round((frames * 1000) / elapsed);
        const frameMs = elapsed / Math.max(1, frames);
        setStats({ fps, frameMs });
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="hidden lg:inline-flex items-center gap-1.5 rounded border border-cyan-400/25 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200 tabular-nums">
      <span>{stats.fps} FPS</span>
      <span className="text-slate-500">·</span>
      <span>{stats.frameMs.toFixed(1)} ms</span>
    </div>
  );
}
