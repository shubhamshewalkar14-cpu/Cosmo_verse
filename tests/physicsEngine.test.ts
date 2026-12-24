import { describe, it, expect } from 'vitest';
import {
  computeSystemEnergy,
  resolveCollisions,
  stepVelocityVerlet,
} from '@/lib/physicsEngine';
import type { SimBody, SimConfig } from '@/types/physics';

const baseConfig: SimConfig = {
  G: 1.0,
  softening: 0.05,
  dt: 0.02,
  substeps: 8,
  mergeOnCollision: true,
  maxBodies: 24,
  maxTrailLength: 100,
};

describe('Velocity Verlet Physics Engine', () => {
  it('conserves mechanical energy accurately across a two-body circular orbit', () => {
    const M = 100;
    const r = 8;
    const v = Math.sqrt(M / r);
    let bodies: SimBody[] = [
      { id: 'star', name: 'Star', kind: 'star', mass: M, radius: 1, position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, color: '#fff', trail: [], isFixed: true },
      { id: 'planet', name: 'Planet', kind: 'planet', mass: 1, radius: 0.3, position: { x: r, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: v }, color: '#38bdf8', trail: [] },
    ];
    const initEnergy = computeSystemEnergy(bodies, baseConfig.G, baseConfig.softening).total;

    for (let i = 0; i < 200; i++) {
      bodies = stepVelocityVerlet(bodies, baseConfig, initEnergy).bodies;
    }

    const finalEnergy = computeSystemEnergy(bodies, baseConfig.G, baseConfig.softening, initEnergy);
    expect(Math.abs(finalEnergy.driftPercent)).toBeLessThan(0.5);
  });

  it('merges overlapping bodies while conserving total mass and momentum', () => {
    const bodies: SimBody[] = [
      { id: 'a', name: 'A', kind: 'planet', mass: 30, radius: 1.0, position: { x: 0, y: 0, z: 0 }, velocity: { x: 2, y: 0, z: 0 }, color: '#fff', trail: [] },
      { id: 'b', name: 'B', kind: 'planet', mass: 10, radius: 0.8, position: { x: 0.5, y: 0, z: 0 }, velocity: { x: -2, y: 0, z: 0 }, color: '#fff', trail: [] },
    ];

    const res = resolveCollisions(bodies, true);
    expect(res.collisions).toBe(1);
    expect(res.bodies).toHaveLength(1);
    expect(res.bodies[0].mass).toBeCloseTo(40);
    // Initial momentum = 30*2 + 10*(-2) = 40 -> merged velocity = 40/40 = 1.0
    expect(res.bodies[0].velocity.x).toBeCloseTo(1.0);
  });

  it('leaves bodies separate when collision merging is disabled', () => {
    const bodies: SimBody[] = [
      { id: 'a', name: 'A', kind: 'planet', mass: 10, radius: 1.0, position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, color: '#fff', trail: [] },
      { id: 'b', name: 'B', kind: 'planet', mass: 10, radius: 1.0, position: { x: 0.2, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, color: '#fff', trail: [] },
    ];
    const res = resolveCollisions(bodies, false);
    expect(res.collisions).toBe(0);
    expect(res.bodies).toHaveLength(2);
  });
});
