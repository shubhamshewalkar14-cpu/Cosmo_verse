export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SimBody {
  id: string;
  name: string;
  kind: 'star' | 'planet' | 'moon' | 'asteroid';
  mass: number; // Simulation units (scaled solar masses or normalized units)
  radius: number; // Visual/collision radius in simulation units
  position: Vec3;
  velocity: Vec3;
  color: string;
  trail: Vec3[];
  isFixed?: boolean;
  emissive?: boolean;
}

export interface SimEnergy {
  kinetic: number;
  potential: number;
  total: number;
  driftPercent: number;
}

export interface SimConfig {
  G: number;
  softening: number;
  dt: number;
  substeps: number;
  mergeOnCollision: boolean;
  maxBodies: number;
  maxTrailLength: number;
}

export interface SimMetrics {
  time: number;
  energy: SimEnergy;
  collisions: number;
  bodyCount: number;
}

export interface SandboxPreset {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  experimentGoal: string;
  G: number;
  softening: number;
  dt: number;
  substeps: number;
  cameraDistance: number;
  bodies: Omit<SimBody, 'trail'>[];
}
