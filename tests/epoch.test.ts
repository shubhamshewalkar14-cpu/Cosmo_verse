import { describe, it, expect } from 'vitest';
import { BUNDLED_SATELLITES } from '@/data/satellites';
import { propagateSatellite } from '@/lib/satellitePropagation';
import { tleEpochMs } from '@/lib/tle';

const iss = BUNDLED_SATELLITES[0];
describe('TLE vs download time', () => {
  it('keeps fractional days, rollover, leap years and rejects malformed dates', () => {
    const decode = (field: string) => tleEpochMs(iss.tleLine1.slice(0, 18) + field);
    expect(decode('57001.00000000')).toBe(Date.UTC(1957, 0, 1));
    expect(decode('56366.50000000')).toBe(Date.UTC(2056, 11, 31, 12));
    expect(decode('25366.50000000')).toBeNaN();
    expect(decode('invalid')).toBeNaN();
    for (const sat of BUNDLED_SATELLITES) {
      expect(Math.abs(tleEpochMs(sat.tleLine1) - Date.parse(sat.epochIso))).toBeLessThanOrEqual(1);
    }
  });
  it('uses the TLE at the 72 h boundary, not a fresh download or legacy metadata', () => {
    const limit = tleEpochMs(iss.tleLine1) + 72 * 3600000;
    const now = new Date(limit + 1).toISOString();
    const sat = { ...iss, downloadedAt: now, epochIso: now };
    expect(propagateSatellite(sat, new Date(limit)).isStale).toBe(false);
    expect(propagateSatellite(sat, new Date(now)).isStale).toBe(true);
    expect(propagateSatellite({ ...sat, tleLine1: 'invalid' }, new Date()).error).toBeTruthy();
  });
  it('matches independent Python sgp4 2.27 TEME + GMST/WGS84 reference for the bundled fixture', () => {
    const p = propagateSatellite(iss, new Date('2025-01-15T14:00:00Z'));
    expect(p.latitudeDeg).toBeCloseTo(27.842713, 4);
    expect(p.longitudeDeg).toBeCloseTo(-158.716968, 4);
    expect(p.altitudeKm).toBeCloseTo(423.083188, 3);
    expect(p.velocityKms).toBeCloseTo(7.658770, 5);
  });
});
