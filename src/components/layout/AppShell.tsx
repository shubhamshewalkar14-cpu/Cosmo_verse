import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu, X, Maximize2, Minimize2, Wifi, WifiOff } from 'lucide-react';
import { Sidebar, NAV_ITEMS } from '@/components/layout/Sidebar';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { FpsMonitor } from '@/components/shared/FpsMonitor';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useProgressStore } from '@/store/useProgressStore';
import { useExplorerStore } from '@/store/useExplorerStore';
import { checkBackendHealth } from '@/lib/apiClient';
import { soundEngine } from '@/lib/sound';
import { cn } from '@/lib/utils';

export function AppShell() {
  const drawer = useRef<HTMLDialogElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const location = useLocation();
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const backgroundAudio = useSettingsStore((s) => s.backgroundAudio);
  const showFpsMonitor = useSettingsStore((s) => s.showFpsMonitor);
  const recordModuleVisit = useProgressStore((s) => s.recordModuleVisit);
  const contextLabel = useExplorerStore((s) => s.contextLabel);

  const currentNav = NAV_ITEMS.find((n) => n.path === location.pathname);

  useEffect(() => {
    drawer.current?.close();
    recordModuleVisit(location.pathname);
  }, [location.pathname, recordModuleVisit]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    soundEngine.setAmbient(backgroundAudio);
    return () => {
      if (!backgroundAudio) soundEngine.stopAmbient();
    };
  }, [backgroundAudio]);

  const refreshHealth = () => {
    checkBackendHealth().then((h) => setBackendOnline(h.status === 'ok'));
  };

  useEffect(() => {
    let active = true;
    checkBackendHealth().then((h) => {
      if (active) setBackendOnline(h.status === 'ok');
    });
    const pollId = window.setInterval(() => {
      if (document.hidden) return;
      checkBackendHealth().then((h) => {
        if (active) setBackendOnline(h.status === 'ok');
      });
    }, 30000);
    document.addEventListener('visibilitychange', refreshHealthOnReturn);
    function refreshHealthOnReturn() {
      if (!document.hidden) refreshHealth();
    }
    const handler = () => setIsFullscreen(document.fullscreenElement === document.documentElement);
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeDrawer = () => drawer.current?.close();
    desktop.addEventListener('change', closeDrawer);
    document.addEventListener('fullscreenchange', handler);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', refreshHealthOnReturn);
      desktop.removeEventListener('change', closeDrawer);
      window.clearInterval(pollId);
      document.removeEventListener('fullscreenchange', handler);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
      } else if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen(v => !v);
    }
  };

  const isViewportPage = ['/solar-system', '/galaxy', '/black-hole', '/satellites', '/gravity-sandbox'].includes(
    location.pathname
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-void text-slate-100">
      {/* Desktop Sidebar */}
      <div className={isFullscreen ? 'hidden' : 'hidden lg:flex shrink-0'}>
        <Sidebar />
      </div>

      {/* Mobile Drawer */}
      <dialog ref={drawer} aria-label="Navigation" className="m-0 h-dvh max-h-none bg-transparent p-0 backdrop:bg-black/70"
        onClick={e => { if (e.target === drawer.current) drawer.current?.close(); }}>
        <div className="flex h-full">
          <Sidebar onNavigate={() => drawer.current?.close()} />
          <button type="button" onClick={() => drawer.current?.close()} aria-label="Close navigation menu"
            className="m-2 grid h-11 w-11 place-items-center rounded-lg border border-sky-400/25 bg-midnight text-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>
      </dialog>

      {/* Main Column */}
      <CommandPalette />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top HUD Bar */}
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-sky-400/12 bg-[#050912]/90 px-3 md:px-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => drawer.current?.showModal()}
              aria-label="Open navigation menu"
              className={cn('inline-flex h-8 w-8 items-center justify-center rounded border border-sky-400/20 text-slate-300 hover:bg-sky-500/10', !isFullscreen && 'lg:hidden')}
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-sm font-semibold text-slate-100 truncate">
                {currentNav?.label || 'CosmoVerse'}
              </span>
              <span className="hidden sm:inline text-slate-600">/</span>
              <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider text-sky-300/75 truncate">
                Focus: {contextLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <FpsMonitor enabled={showFpsMonitor} />
            <span className="hidden xl:inline-flex items-center rounded border border-sky-400/15 bg-slate-900/70 px-2 py-0.5 font-mono text-[10px] text-slate-400">
              Ctrl+K
            </span>
            <button
              type="button"
              onClick={refreshHealth}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider border transition-opacity hover:opacity-85 focus-ring',
                backendOnline
                  ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-400/25 bg-amber-500/10 text-amber-200'
              )}
              title={
                backendOnline === null ? 'Checking API' : backendOnline
                  ? 'FastAPI backend connected (click to re-check)'
                  : 'FastAPI unreachable; data sources vary by module (click to retry)'
              }
            >
              {backendOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span className="hidden sm:inline">{backendOnline === null ? 'Checking API' : backendOnline ? 'API Connected' : 'API unavailable'}</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-sky-400/15 text-slate-300 hover:border-sky-400/35 hover:bg-sky-500/10 hover:text-sky-200 focus-ring"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className={cn('relative flex-1 min-h-0', isViewportPage ? 'simulation-main overflow-hidden' : 'overflow-y-auto p-3 sm:p-4 md:p-6 cosmic-grid')}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
