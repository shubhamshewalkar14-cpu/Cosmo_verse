import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { SOLAR_SYSTEM_DATA } from '@/data/planets';
import { SPACE_MISSIONS } from '@/data/missions';
import { GALAXIES_DATA } from '@/data/galaxies';
import { NAV_ITEMS } from '@/components/layout/Sidebar';

interface CommandItem {
  id: string;
  label: string;
  group: string;
  route: string;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
        setQuery('');
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const allItems = useMemo<CommandItem[]>(() => {
    const nav = NAV_ITEMS.map((n) => ({
      id: `nav-${n.path}`,
      label: n.label,
      group: 'Module',
      route: n.path,
    }));
    const bodies = SOLAR_SYSTEM_DATA.map((b) => ({
      id: `body-${b.id}`,
      label: b.name,
      group: b.type === 'star' ? 'Star' : 'Planet',
      route: `/planets?body=${b.id}`,
    }));
    const galaxies = GALAXIES_DATA.map((g) => ({
      id: `gal-${g.id}`,
      label: `${g.name} Galaxy`,
      group: 'Galaxy',
      route: '/galaxy',
    }));
    const missions = SPACE_MISSIONS.map((m) => ({
      id: `mis-${m.id}`,
      label: m.name,
      group: `Mission (${m.agency})`,
      route: `/missions?id=${m.id}`,
    }));
    return [...nav, ...bodies, ...galaxies, ...missions];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 14);
    return allItems.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)).slice(0, 14);
  }, [allItems, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/70 backdrop-blur-sm pt-20 px-4" onClick={() => setOpen(false)}>
      <div
        className="w-full max-w-lg rounded-xl border border-sky-400/30 bg-[#060c1a]/95 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-sky-400/15 px-3.5 py-3">
          <Search className="h-4 w-4 text-sky-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, planet, galaxy, or mission..."
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button type="button" onClick={() => setOpen(false)} aria-label="Close command palette" className="text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">No matching destinations found.</div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  navigate(item.route);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs text-slate-200 hover:bg-sky-500/15 transition-colors"
              >
                <div>
                  <span className="font-medium text-white">{item.label}</span>
                  <span className="ml-2 font-mono text-[10px] text-sky-300/70">{item.group}</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-sky-400/12 bg-slate-950/60 px-3.5 py-2 font-mono text-[10px] text-slate-500">
          <span>Click any item to navigate</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
