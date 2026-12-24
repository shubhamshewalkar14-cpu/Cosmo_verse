import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Orbit,
  Globe,
  Sparkles,
  CircleDot,
  Satellite,
  Atom,
  Rocket,
  Calendar,
  Bot,
  BookOpen,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Home,
  Award,
  Telescope,
  Flame,
  SunMoon,
  Mountain,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useProgressStore } from '@/store/useProgressStore';
import { ACHIEVEMENTS } from '@/data/quizzes';

export const NAV_ITEMS = [
  { path: '/dashboard', label: 'Mission Control', icon: LayoutDashboard },
  { path: '/solar-system', label: 'Solar System', icon: Orbit },
  { path: '/planets', label: 'Planet Explorer', icon: Globe },
  { path: '/galaxy', label: 'Galaxy Explorer', icon: Sparkles },
  { path: '/black-hole', label: 'Black Hole Sim', icon: CircleDot },
  { path: '/satellites', label: 'Satellite Tracker', icon: Satellite },
  { path: '/gravity-sandbox', label: 'Gravity Sandbox', icon: Atom },
  { path: '/missions', label: 'Space Missions', icon: Rocket },
  { path: '/events', label: 'Cosmic Events', icon: Calendar },
  { path: '/exoplanets', label: 'Exoplanets', icon: Telescope },
  { path: '/stellar-evolution', label: 'Stellar Evolution', icon: Flame },
  { path: '/eclipses', label: 'Eclipse Sim', icon: SunMoon },
  { path: '/surface', label: 'Surface Explorer', icon: Mountain },
  { path: '/assistant', label: 'AI Assistant', icon: Bot },
  { path: '/encyclopedia', label: 'Encyclopedia', icon: BookOpen },
  { path: '/settings', label: 'Settings', icon: Settings },
] as const;

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const collapsed = useSettingsStore((s) => !onNavigate && s.sidebarCollapsed);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const unlockedCount = useProgressStore((s) => s.unlockedAchievements.length);
  const location = useLocation();

  return (
    <aside
      aria-label="Primary Navigation"
      className={cn(
        'flex h-full flex-col border-r border-sky-400/15 bg-[#050912]/95 backdrop-blur-xl transition-all duration-200',
        collapsed ? 'w-[64px]' : 'w-[228px]'
      )}
    >
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between border-b border-sky-400/12 px-3">
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 overflow-hidden focus-ring rounded"
          title="CosmoVerse Home"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-sky-400/30 bg-sky-500/10">
            <svg viewBox="0 0 32 32" className="h-5 w-5">
              <ellipse cx="16" cy="16" rx="13" ry="5" fill="none" stroke="#22d3ee" strokeWidth="1.6" transform="rotate(-24 16 16)" />
              <circle cx="16" cy="16" r="5" fill="#38bdf8" />
            </svg>
          </div>
          {!collapsed && (
            <div className="truncate">
              <div className="font-display text-sm font-bold tracking-wider text-white">COSMOVERSE</div>
              <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-sky-400/75">Space Explorer</div>
            </div>
          )}
        </NavLink>
        <button
          type="button"
          onClick={() => updateSetting('sidebarCollapsed', !collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-sky-500/10 hover:text-sky-200 focus-ring"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onNavigate}
              title={item.label}
              className={cn(
                'group flex items-center gap-3 rounded-md px-2.5 py-2 text-xs font-medium transition-all focus-ring',
                active
                  ? 'bg-sky-500/15 text-sky-200 border border-sky-400/30 shadow-glow-sm'
                  : 'text-slate-400 border border-transparent hover:bg-sky-500/8 hover:text-slate-100'
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-sky-300' : 'text-slate-400 group-hover:text-sky-300')} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer status */}
      <div className="border-t border-sky-400/12 p-2.5 space-y-2">
        {!collapsed && (
          <NavLink
            to="/encyclopedia?tab=achievements"
            onClick={onNavigate}
            className="flex items-center justify-between rounded-md border border-indigo-400/20 bg-indigo-500/10 px-2.5 py-1.5 text-[11px] text-indigo-200 hover:bg-indigo-500/20 transition-colors focus-ring"
          >
            <span className="flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-amber-300" />
              Badges
            </span>
            <span className="font-mono text-[10px]">
              {unlockedCount}/{ACHIEVEMENTS.length}
            </span>
          </NavLink>
        )}
        <NavLink
          to="/"
          onClick={onNavigate}
          title="Return to Landing Page"
          className={cn(
            'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[11px] text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 transition-colors focus-ring',
            collapsed && 'justify-center'
          )}
        >
          <Home className="h-3.5 w-3.5 shrink-0" />
          {!collapsed && <span>Landing View</span>}
        </NavLink>
      </div>
    </aside>
  );
}
