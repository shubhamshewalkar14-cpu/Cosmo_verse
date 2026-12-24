export type DataProvenance = 'LIVE' | 'CACHED' | 'OFFLINE' | 'HISTORICAL' | 'SIMULATED' | 'ESTIMATE';

export interface AtmosphereGas {
  name: string;
  formula: string;
  percentage: number;
  color: string;
}

export interface MoonInfo {
  id: string;
  name: string;
  radiusKm: number;
  distanceKm: number; // Semi-major axis from parent planet
  orbitalPeriodDays: number;
  color: string;
  description: string;
  visualScaleRadius: number;
  visualOrbitRadius: number;
}

export interface CelestialBody {
  id: string;
  name: string;
  type: 'star' | 'planet' | 'dwarf-planet' | 'moon';
  subtitle: string;
  description: string;
  // Physical properties (SI / standard astronomical units)
  diameterKm: number;
  massKg: number;
  massDisplay: string;
  surfaceGravityMs2: number;
  escapeVelocityKms: number;
  meanTempC: number;
  minTempC?: number;
  maxTempC?: number;
  distanceAU: number;
  distanceMillionKm: number;
  orbitalPeriodDays: number;
  rotationPeriodHours: number; // Negative indicates retrograde rotation
  axialTiltDeg: number;
  eccentricity: number;
  inclinationDeg: number;
  knownMoons: number;
  moonsSourceDate: string;
  atmosphere: AtmosphereGas[];
  facts: string[];
  source: string;
  // Visual properties for 3D rendering
  color: string;
  accentColor: string;
  hasAtmosphere?: boolean;
  atmosphereColor?: string;
  atmosphereIntensity?: number;
  hasClouds?: boolean;
  hasRings?: boolean;
  ringInnerRatio?: number;
  ringOuterRatio?: number;
  ringColor?: string;
  educationalRadius: number;
  educationalOrbitRadius: number;
  realisticOrbitRadius: number;
  realisticRadius: number;
  majorMoons: MoonInfo[];
}

export interface GalaxyInfo {
  id: string;
  name: string;
  catalogId: string;
  classification: string;
  distanceMLy: number;
  diameterLy: number;
  estimatedStars: string;
  armCount: number;
  spiralTightness: number;
  coreSize: number;
  coreColor: string;
  armColor: string;
  outerColor: string;
  dustColor: string;
  tiltDeg: number;
  description: string;
  facts: string[];
  source: string;
}

export interface BlackHolePreset {
  id: string;
  name: string;
  category: 'stellar-mass' | 'supermassive';
  hostGalaxy: string;
  distance: string;
  massSolarMasses: number;
  massDisplay: string;
  schwarzschildRadiusKm: number;
  spinEstimate: string;
  hasRelativisticJets: boolean;
  diskColorInner: string;
  diskColorOuter: string;
  description: string;
  facts: string[];
  source: string;
  sourceDate: string;
}

export interface CosmicEvent {
  id: string;
  title: string;
  category: 'solar-eclipse' | 'lunar-eclipse' | 'meteor-shower' | 'conjunction' | 'supermoon' | 'neo' | 'solstice-equinox';
  dateLabel: string;
  isoDate?: string;
  recurrence?: string;
  peakRate?: string;
  summary: string;
  viewingNotes: string;
  provenance: DataProvenance;
  source: string;
}

export interface EncyclopediaEntry {
  id: string;
  title: string;
  category:
    | 'Planets'
    | 'Dwarf Planets'
    | 'Moons'
    | 'Stars'
    | 'Galaxies'
    | 'Black Holes'
    | 'Nebulae'
    | 'Asteroids'
    | 'Comets'
    | 'Exoplanets'
    | 'Satellites'
    | 'Cosmology'
    | 'Space Missions';
  summary: string;
  details: string[];
  keyStats: { label: string; value: string }[];
  references: string[];
  relatedIds?: string[];
}

export interface QuizQuestion {
  id: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  target: number;
  category: string;
}

export interface GuidedTourStep {
  id: string;
  title: string;
  description: string;
  route: string;
  targetId?: string;
  tip: string;
}

export interface SpaceNewsItem {
  id: string;
  title: string;
  summary: string;
  agency: string;
  date: string;
  url: string;
  category: string;
  provenance: DataProvenance;
}

export interface NeoRecord {
  id: string;
  name: string;
  estimatedDiameterMeters: { min: number; max: number };
  relativeVelocityKms: number;
  missDistanceKm: number;
  closeApproachDate: string;
  isPotentiallyHazardous: boolean;
  provenance: DataProvenance;
  source: string;
}
