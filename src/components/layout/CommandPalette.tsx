import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigation } from '@/store/useNavigation';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { SOLAR_SYSTEM_DATA } from '@/data/planets';
import { SPACE_MISSIONS } from '@/data/missions';
import { GALAXIES_DATA } from '@/data/galaxies';
import { destinations } from '@/components/layout/Sidebar';

interface CommandItem {
  id: string;
  label: string;
  group: string;
  route: string;
}

export function CommandPalette() {

  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const searches = useNavigation(s => s.searches);
  const navigate = useNavigate();

  function search(value: string) {
    setQuery(value);
    setIndex(0);
    input.current?.focus();
  }
  function toggle() {
    const el = dialog.current;
    if (!el) return;
    if (el.open) return el.close();
    el.showModal();
    search('');
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!e.repeat) toggle();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  const allItems = useMemo<CommandItem[]>(() => {
    const nav = destinations.map((n) => ({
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
      route: '/galaxy?id=' + g.id,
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
    if (!q) return allItems;
    return allItems.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q));
  }, [allItems, query]);


  function select(item?: CommandItem) {
    if (!item) return;
    if (query.trim()) useNavigation.getState().remember('searches', query.trim());
    dialog.current?.close();
    navigate(item.route);
  }
  function highlight(label: string) {
    const q = query.trim();
    const i = label.toLowerCase().indexOf(q.toLowerCase());
    if (!q || i < 0) return label;
    return <>{label.slice(0,i)}<mark className="bg-transparent font-bold text-cyan-300">{label.slice(i,i+q.length)}</mark>{label.slice(i+q.length)}</>;
  }
  useEffect(() => {
    if (dialog.current?.open) document.getElementById('destination-'+index)?.scrollIntoView({block:'nearest'});
  }, [index,query]);

  return <>
    <button aria-label="Search destinations" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k" onClick={toggle}
      className="focus-ring flex h-8 items-center justify-center gap-2 rounded border border-sky-400/20 px-2 text-sky-200">
      <Search size={15}/><span className="hidden text-xs xl:inline">Ctrl K</span>
    </button>
    <dialog ref={dialog} aria-modal="true" aria-label="Command palette"
      onKeyDown={e => {
        if (e.key !== 'Tab') return;
        const items = e.currentTarget.querySelectorAll<HTMLElement>('input, button');
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && e.target === first) { e.preventDefault(); last.focus(); }
        if (!e.shiftKey && e.target === last) { e.preventDefault(); first.focus(); }
      }}
      onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}
      className="m-auto w-[92vw] max-w-lg rounded-xl border border-sky-400/30 bg-midnight p-0 text-slate-100 backdrop:bg-black/70">
      <div className="p-3">
        <div className="flex items-center gap-2 border-b border-sky-400/20">
          <Search size={16}/>
          <input ref={input} role="combobox" aria-label="Search modules and objects" aria-expanded="true"
            aria-controls="destinations" aria-autocomplete="list" maxLength={80}
            aria-activedescendant={filtered[index] ? 'destination-'+index : undefined}
            className="h-12 min-w-0 flex-1 bg-transparent text-base focus:outline-none" placeholder="Find a planet or module…"
            value={query} onChange={e => search(e.target.value)}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Enter') { e.preventDefault(); select(filtered[index]); }
              if (filtered.length && ['ArrowUp','ArrowDown'].includes(e.key)) {
                e.preventDefault();
                setIndex(i => (i + (e.key === 'ArrowUp' ? -1 : 1) + filtered.length) % filtered.length);
              }
            }} />
          <button aria-label="Close command palette" onClick={() => dialog.current?.close()}><X size={16}/></button>
        </div>
        {!query && searches.length > 0 && <div className="flex items-center gap-2 overflow-x-auto py-1 text-xs text-sky-200">
          Recent {searches.map(q => <button key={q} className="max-w-40 shrink-0 truncate rounded bg-sky-500/10 px-2" onClick={() => search(q)}>{q}</button>)}
        </div>}
        <ul role="listbox" aria-label="Destinations" id="destinations" className="max-h-[46dvh] overflow-y-auto">
          {filtered.map((item,i) => <li role="option" id={'destination-'+i} key={item.id} aria-selected={index === i}
            onClick={() => select(item)} className="flex min-h-11 cursor-pointer items-center gap-3 rounded px-3 text-sm hover:bg-sky-500/10 aria-selected:bg-sky-500/20">
            <span className="flex-1">{highlight(item.label)}</span><span className="text-xs text-slate-400">{highlight(item.group)}</span><ArrowRight size={14}/>
          </li>)}
        </ul>
        {!filtered.length && <p role="status" className="p-4 text-sm">No matching destinations.</p>}
        <p className="mt-2 hidden text-xs text-slate-400 sm:block">↑ ↓ Navigate · Enter to open · Esc to close</p>
      </div>
    </dialog>
  </>;
}
