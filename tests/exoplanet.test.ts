import { describe, it, expect } from 'vitest';
import {
  estimateSurfaceGravityMs2,
  formatMaybeValue,
  getExoplanetPalette,
  hashPlanetSeed,
  starTempToHex,
} from '@/lib/exoplanetApi';
import { OFFLINE_EXOPLANETS } from '@/data/exoplanetsOffline';

describe('Exoplanet Helpers & Scientific Truthfulness', () => {
  it('generates deterministic seeds and palettes for the same exoplanet name', () => {
    const t1 = OFFLINE_EXOPLANETS.find((p) => p.pl_name === 'TRAPPIST-1 e')!;
    expect(hashPlanetSeed(t1.pl_name)).toBe(hashPlanetSeed('TRAPPIST-1 e'));
    expect(getExoplanetPalette(t1)).toEqual(getExoplanetPalette(t1));
  });

  it('displays Not Available for null values and preserves measurement uncertainties', () => {
    expect(formatMaybeValue(null, 'M⊕')).toBe('Not Available');
    expect(formatMaybeValue(0.692, 'M⊕', 3, 0.022, -0.022)).toBe('0.692 (+0.022 / −0.022) M⊕');
  });

  it('computes surface gravity only when both mass and radius are present', () => {
    const earthAnalog = { ...OFFLINE_EXOPLANETS[0], pl_bmasse: 1.0, pl_rade: 1.0 };
    expect(estimateSurfaceGravityMs2(earthAnalog)).toBeCloseTo(9.80665, 3);
    const missing = { ...OFFLINE_EXOPLANETS[0], pl_bmasse: null };
    expect(estimateSurfaceGravityMs2(missing)).toBeNull();
  });

  it('maps stellar effective temperatures to physically plausible spectral tints', () => {
    expect(starTempToHex(2600)).toBe('#ff6f42');
    expect(starTempToHex(5778)).toBe('#fff4dc');
    expect(starTempToHex(null)).toBe('#fff3df');
  });
});
