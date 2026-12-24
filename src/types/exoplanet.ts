export type ExoplanetClass =
  | 'Rocky'
  | 'Super-Earth'
  | 'Sub-Neptune'
  | 'Neptune-like'
  | 'Gas Giant'
  | 'Hot Jupiter'
  | 'Unknown';

export interface ExoplanetRecord {
  id: string;
  pl_name: string;
  hostname: string;
  disc_year: number | null;
  discoverymethod: string | null;
  disc_facility: string | null;
  pl_refname?: string | null;
  sy_dist_pc: number | null;
  distance_ly: number | null;
  pl_bmasse: number | null;
  pl_bmasseerr1: number | null;
  pl_bmasseerr2: number | null;
  pl_rade: number | null;
  pl_radeerr1: number | null;
  pl_radeerr2: number | null;
  pl_orbper: number | null;
  pl_orbeccen: number | null;
  pl_orbsmax: number | null;
  pl_eqt: number | null;
  st_teff: number | null;
  st_mass: number | null;
  st_rad: number | null;
  st_lum_log10: number | null;
  st_lum_solar: number | null;
  ra: number | null;
  dec: number | null;
  planet_class: ExoplanetClass;
}

export interface ExoplanetQueryResponse {
  total_confirmed: number;
  loaded_count: number;
  filtered_total: number;
  page: number;
  limit: number;
  last_synced: string | null;
  provenance: 'LIVE' | 'CACHED' | 'OFFLINE';
  source: string;
  methods: string[];
  classes: string[];
  items: ExoplanetRecord[];
}
