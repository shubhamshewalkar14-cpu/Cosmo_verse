import { describe, it, expect } from 'vitest';
import {
  calculateBodyWeight,
  calculateSchwarzschildRadiusKm,
  calculateTimeDilationFactor,
  computeKeplerOrbitPosition,
  generateOrbitPoints,
  solveKeplerEquation,
} from '@/lib/orbitalMath';

describe('Orbital & Astrophysical Calculations', () => {
  it('computes Schwarzschild radius accurately for 1 solar mass (~2.95 km)', () => {
    const rs = calculateSchwarzschildRadiusKm(1);
    expect(rs).toBeGreaterThan(2.94);
    expect(rs).toBeLessThan(2.97);
  });

  it('computes Sagittarius A* Schwarzschild radius near ~12.2M km', () => {
    const rs = calculateSchwarzschildRadiusKm(4.154e6);
    expect(rs / 1e6).toBeCloseTo(12.27, 1);
  });

  it('computes gravitational time dilation correctly', () => {
    expect(calculateTimeDilationFactor(1.0)).toBe(0);
    expect(calculateTimeDilationFactor(0.5)).toBe(0);
    expect(calculateTimeDilationFactor(4.0)).toBeCloseTo(Math.sqrt(0.75), 5);
  });

  it('calculates planetary weight ratios accurately', () => {
    expect(calculateBodyWeight(100, 9.80665)).toBeCloseTo(100, 3);
    expect(calculateBodyWeight(100, 3.72)).toBeCloseTo(37.93, 1);
    expect(calculateBodyWeight(0, 24.79)).toBe(0);
  });

  it('solves Kepler equation accurately', () => {
    const M = 1.25;
    const e = 0.25;
    const E = solveKeplerEquation(M, e);
    expect(E - e * Math.sin(E)).toBeCloseTo(M, 6);
  });

  it('generates closed elliptical orbits', () => {
    const pts = generateOrbitPoints(10, 0.2, 5, 64);
    expect(pts).toHaveLength(65);
    const p0 = computeKeplerOrbitPosition(10, 0.2, 0, 0);
    expect(p0.x).toBeCloseTo(8, 5); // perihelion = a*(1-e)
  });
});
