import { useNavigation } from '@/store/useNavigation';
import { Star, ChevronDown, Earth } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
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
  { path: '/black-hole', label: 'Black Hole Simulator', icon: CircleDot },
  { path: '/satellites', label: 'Satellite Tracker', icon: Satellite },
  { path: '/gravity-sandbox', label: 'Gravity Sandbox', icon: Atom },
  { path: '/missions', label: 'Space Missions', icon: Rocket },
  { path: '/events', label: 'Cosmic Events', icon: Calendar },
  { path: '/exoplanets', label: 'Exoplanets', icon: Telescope },
  { path: '/stellar-evolution', label: 'Stellar Evolution', icon: Flame },
  { path: '/eclipses', label: 'Eclipse Simulator', icon: SunMoon },
  { path: '/surface', label: 'Surface Explorer', icon: Mountain },
  { path: '/assistant', label: 'Cosmo AI Assistant', icon: Bot },
  { path: '/encyclopedia', label: 'Encyclopedia', icon: BookOpen },
  { path: '/settings', label: 'Settings', icon: Settings },
] as const;

export const MAP_PATH = '/planets?body=earth&mode=map';
export const destinations = [...NAV_ITEMS, {path:MAP_PATH, label:'Earth Map', icon:Earth}];

export function currentPath({pathname, search}: {pathname:string; search:string}) {
  const params = new URLSearchParams(search);
  return pathname === '/planets' && (params.get('body') || 'earth') === 'earth' && params.get('mode') === 'map'
    ? MAP_PATH : pathname;
}

const groups = {
  Explore: ['/solar-system','/planets','/galaxy','/exoplanets','/surface'],
  Simulate: ['/black-hole','/gravity-sandbox','/stellar-evolution','/eclipses'],
  'Live Data': ['/satellites','/events',MAP_PATH],
  Learn: ['/missions','/encyclopedia','/assistant'],
};

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const collapsed = useSettingsStore((s) => !onNavigate && s.sidebarCollapsed);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const unlockedCount = useProgressStore((s) => s.unlockedAchievements.length);
  const path = currentPath(useLocation());
  const {favorites, recent, folded, toggle} = useNavigation();

  function row(url: string, shortcut?: string) {
    const item = destinations.find(d => d.path === url);
    if (!item) return null;
    const active = path === url;
    const saved = favorites.includes(url);
    return <div key={url} className={cn('flex items-center rounded-md text-xs',
      active ? 'bg-sky-500/15 text-sky-200 ring-1 ring-inset ring-sky-400/35' : 'text-slate-300 hover:bg-sky-500/10')}>
      <Link to={url} onClick={onNavigate} title={item.label} aria-current={active ? 'page' : undefined}
        aria-label={shortcut ? shortcut + ': ' + item.label : item.label}
        className="focus-ring flex min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 py-2">
        <item.icon className="h-4 w-4 shrink-0" />
        {!collapsed && <span>{item.label}</span>}
      </Link>
      {!collapsed && !shortcut && url !== '/dashboard' && url !== '/settings' &&
        <button className="focus-ring grid h-8 w-8 shrink-0 place-items-center rounded hover:text-amber-300 max-lg:h-11 max-lg:w-11"
          aria-label={'Favorite ' + item.label} aria-pressed={saved} onClick={() => toggle('favorites',url)}>
          <Star className={cn('h-3.5 w-3.5', saved ? 'fill-amber-300 text-amber-300' : 'text-slate-500')} />
        </button>}
    </div>;
  }
  function group(label:string, urls:string[], shortcut=false) {
    if (!urls.length || (shortcut && collapsed)) return null;
    const expanded = collapsed || !folded.includes(label);
    return <section key={label} className="mt-2">
      {!collapsed && <button type="button" aria-expanded={expanded} onClick={() => toggle('folded',label)}
        className="hud-label focus-ring flex w-full items-center justify-between rounded px-2 py-2 max-lg:min-h-11">
        {label}<ChevronDown className={cn('h-3 w-3', !expanded && '-rotate-90')} />
      </button>}
      {expanded && urls.map(url => row(url, shortcut ? label : undefined))}
    </section>;
  }

  return (
    <aside
      aria-label="Primary Navigation"
      className={cn(
        'flex h-full flex-col border-r border-sky-400/15 bg-[#050912]/95 backdrop-blur-xl transition-all duration-200',
        collapsed ? 'w-[64px]' : 'w-[228px]'
      )}
    >
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between border-b border-sky-400/12 px-1">
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 overflow-hidden lg:shrink-0 focus-ring rounded"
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
        {row('/dashboard')}
        {group('Favorites', favorites, true)}
        {Object.entries(groups).map(([label, urls]) => group(label, urls))}
        {group('Recent', recent.filter(url => url !== path).slice(0,3), true)}
      </nav>

      {/* Footer status */}
      <div className="border-t border-sky-400/12 p-2.5 space-y-2">
        {row('/settings')}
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
