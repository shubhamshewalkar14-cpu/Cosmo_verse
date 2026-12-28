import type { DataProvenance } from './astronomy';

export type SatelliteCategory = 'station' | 'telescope' | 'starlink' | 'gps' | 'weather';

export interface SatelliteRecord {
  id: string;
  name: string;
  noradId: string;
  category: SatelliteCategory;
  operator: string;
  tleLine1: string;
  tleLine2: string;
  epochIso: string;
  downloadedAt?: string;
  description: string;
  provenance: DataProvenance;
  source: string;
}

export interface SatellitePosition {
  id: string;
  name: string;
  category: SatelliteCategory;
  latitudeDeg: number;
  longitudeDeg: number;
  altitudeKm: number;
  velocityKms: number;
  orbitalPeriodMin: number;
  x: number; // 3D scene coords (Earth radius = SCENE_EARTH_RADIUS)
  y: number;
  z: number;
  isStale: boolean;
  ageHours: number;
  error?: string;
}
