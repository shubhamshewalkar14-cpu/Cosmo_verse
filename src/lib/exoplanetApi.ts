import type { ExoplanetClass, ExoplanetQueryResponse, ExoplanetRecord } from '@/types/exoplanet';
import { OFFLINE_EXOPLANETS } from '@/data/exoplanetsOffline';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

export interface ExoplanetQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  method?: string;
  planetClass?: string;
  yearMin?: number | null;
  yearMax?: number | null;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export async function fetchExoplanets(params: ExoplanetQueryParams): Promise<ExoplanetQueryResponse> {
  const qs = new URLSearchParams();
  qs.set('page', String(params.page ?? 1));
  qs.set('limit', String(params.limit ?? 24));
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.method && params.method !== 'All') qs.set('method', params.method);
  if (params.planetClass && params.planetClass !== 'All') qs.set('planet_class', params.planetClass);
  if (params.yearMin) qs.set('year_min', String(params.yearMin));
  if (params.yearMax) qs.set('year_max', String(params.yearMax));
  if (params.sortBy) qs.set('sort_by', params.sortBy);
  if (params.sortDir) qs.set('sort_dir', params.sortDir);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 16000);
  try {
    const res = await fetch(`${API_BASE}/api/exoplanets?${qs.toString()}`, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as ExoplanetQueryResponse;
  } catch {
    // Graceful verified offline fallback
    const q = (params.search || '').trim().toLowerCase();
    let items = OFFLINE_EXOPLANETS.filter((item) => {
      const sOk = !q || item.pl_name.toLowerCase().includes(q) || item.hostname.toLowerCase().includes(q);
      const mOk = !params.method || params.method === 'All' || item.discoverymethod === params.method;
      const cOk = !params.planetClass || params.planetClass === 'All' || item.planet_class === params.planetClass;
      const yMinOk = !params.yearMin || (item.disc_year !== null && item.disc_year >= params.yearMin);
      const yMaxOk = !params.yearMax || (item.disc_year !== null && item.disc_year <= params.yearMax);
      return sOk && mOk && cOk && yMinOk && yMaxOk;
    });
    const sortBy = (params.sortBy || 'disc_year') as keyof ExoplanetRecord;
    const rev = params.sortDir !== 'asc';
    items = items.slice().sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return rev ? bv - av : av - bv;
      return rev ? String(bv).localeCompare(String(av)) : String(av).localeCompare(String(bv));
    });
    const limit = params.limit ?? 24;
    const page = params.page ?? 1;
    return {
      total_confirmed: OFFLINE_EXOPLANETS.length,
      loaded_count: OFFLINE_EXOPLANETS.length,
      filtered_total: items.length,
      page,
      limit,
      last_synced: 'Verified Offline Reference Subset',
      provenance: 'OFFLINE',
      source: 'Offline Verified NASA Subset (service unavailable)',
      methods: ['Radial Velocity', 'Transit'],
      classes: ['Gas Giant', 'Hot Jupiter', 'Rocky', 'Sub-Neptune', 'Super-Earth'],
      items: items.slice((page - 1) * limit, page * limit),
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function triggerExoplanetSync(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/exoplanets/sync`, { method: 'POST' });
    return res.ok;
  } catch {
    return false;
  }
}

/** Deterministic string hash so a given exoplanet always keeps the same procedural appearance. */
export function hashPlanetSeed(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}

/** Estimates blackbody-like host star color hex from effective temperature (Kelvin). */
export function starTempToHex(teffK: number | null): string {
  if (teffK == null) return '#fff3df';
  if (teffK < 3200) return '#ff6f42'; // Late M-dwarf
  if (teffK < 3900) return '#ff9c59'; // Early M-dwarf
  if (teffK < 5200) return '#ffc987'; // K-dwarf
  if (teffK < 6000) return '#fff4dc'; // G-star
  if (teffK < 7200) return '#e8f1ff'; // F-star
  return '#a8d0ff'; // A/B hot star
}

/** Palette pairs for deterministic artist-inspired exoplanet visualizations (NOT confirmed colors). */
export function getExoplanetPalette(planet: ExoplanetRecord): {
  base: string;
  secondary: string;
  accent: string;
  atmosphere: string;
  hasRings: boolean;
} {
  const seed = hashPlanetSeed(planet.pl_name);
  const pick = seed % 3;
  const cls: ExoplanetClass = planet.planet_class;
  const hot = planet.pl_eqt !== null && planet.pl_eqt >= 900;

  if (cls === 'Hot Jupiter') {
    return pick === 0
      ? { base: '#2c1411', secondary: '#b8421f', accent: '#ff944d', atmosphere: '#ff6e3a', hasRings: false }
      : pick === 1
        ? { base: '#1e1621', secondary: '#8c2f39', accent: '#f4a261', atmosphere: '#ff7b54', hasRings: false }
        : { base: '#331c10', secondary: '#a44a24', accent: '#ffd166', atmosphere: '#f97316', hasRings: false };
  }
  if (cls === 'Gas Giant') {
    return pick === 0
      ? { base: '#8d7355', secondary: '#d8c3a5', accent: '#e7b980', atmosphere: '#e8d4b0', hasRings: seed % 4 === 0 }
      : pick === 1
        ? { base: '#4a5568', secondary: '#a0aec0', accent: '#c9a679', atmosphere: '#a8c2d8', hasRings: seed % 3 === 0 }
        : { base: '#6f4e37', secondary: '#c8a986', accent: '#a8643a', atmosphere: '#dcb88a', hasRings: seed % 5 === 0 };
  }
  if (cls === 'Neptune-like') {
    return pick === 0
      ? { base: '#1d4ed8', secondary: '#60a5fa', accent: '#bae6fd', atmosphere: '#38bdf8', hasRings: seed % 5 === 0 }
      : { base: '#0f4c5c', secondary: '#2ec4b6', accent: '#cbf3f0', atmosphere: '#22d3ee', hasRings: false };
  }
  if (cls === 'Sub-Neptune') {
    return pick === 0
      ? { base: '#334e68', secondary: '#627d98', accent: '#9fb3c8', atmosphere: '#60a5fa', hasRings: false }
      : { base: '#2c3e50', secondary: '#4ca1af', accent: '#c4e0e5', atmosphere: '#38bdf8', hasRings: false };
  }
  if (cls === 'Super-Earth' || cls === 'Rocky') {
    if (hot) {
      return { base: '#2b1b17', secondary: '#5c2c1d', accent: '#ff6b2b', atmosphere: '#ff7a45', hasRings: false };
    }
    const cold = planet.pl_eqt !== null && planet.pl_eqt < 220;
    if (cold) {
      return { base: '#475569', secondary: '#94a3b8', accent: '#e2e8f0', atmosphere: '#7dd3fc', hasRings: false };
    }
    return pick === 0
      ? { base: '#2a4a6e', secondary: '#5c7c66', accent: '#d8cfb8', atmosphere: '#5caeff', hasRings: false }
      : pick === 1
        ? { base: '#5f4637', secondary: '#8c6a50', accent: '#cbd5e1', atmosphere: '#93c5fd', hasRings: false }
        : { base: '#3b4f62', secondary: '#7a6855', accent: '#9bb5c7', atmosphere: '#60a5fa', hasRings: false };
  }
  return { base: '#475569', secondary: '#64748b', accent: '#cbd5e1', atmosphere: '#94a3b8', hasRings: false };
}

/** Computes estimated surface gravity in m/s² only when both mass & radius are known. */
export function estimateSurfaceGravityMs2(planet: ExoplanetRecord): number | null {
  if (planet.pl_bmasse == null || planet.pl_rade == null || planet.pl_rade <= 0) return null;
  return 9.80665 * (planet.pl_bmasse / (planet.pl_rade * planet.pl_rade));
}

export function formatMaybeValue(value: number | null, unit: string, digits = 2, err1?: number | null, err2?: number | null): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Not Available';
  const base = value >= 1000 ? Math.round(value).toLocaleString() : value.toFixed(digits);
  if (err1 != null && err2 != null) {
    return `${base} (+${Math.abs(err1).toFixed(digits)} / −${Math.abs(err2).toFixed(digits)}) ${unit}`.trim();
  }
  return `${base} ${unit}`.trim();
}
