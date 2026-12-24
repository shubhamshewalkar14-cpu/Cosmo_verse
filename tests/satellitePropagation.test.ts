import { describe, it, expect } from 'vitest';
import { propagateSatellite, generateSatelliteTrack } from '@/lib/satellitePropagation';
import { BUNDLED_SATELLITES } from '@/data/satellites';

describe('SGP4 Satellite Propagation', () => {
  it('propagates ISS TLE into valid geodetic coordinates and flags stale epochs', () => {
    const iss = BUNDLED_SATELLITES.find((s) => s.id === 'iss')!;
    const pos = propagateSatellite(iss, new Date('2025-01-15T14:00:00Z'));
    expect(pos.error).toBeUndefined();
    expect(pos.latitudeDeg).toBeGreaterThanOrEqual(-90);
    expect(pos.latitudeDeg).toBeLessThanOrEqual(90);
    expect(pos.altitudeKm).toBeGreaterThan(200);
    expect(pos.altitudeKm).toBeLessThan(600);
    expect(pos.isStale).toBe(false);

    const stalePos = propagateSatellite(iss, new Date('2026-12-24T00:00:00Z'));
    expect(stalePos.isStale).toBe(true);
  });

  it('generates orbit and ground track point arrays', () => {
    const hubble = BUNDLED_SATELLITES.find((s) => s.id === 'hubble')!;
    const track = generateSatelliteTrack(hubble, new Date('2025-01-15T10:00:00Z'), 32);
    expect(track.orbit.length).toBeGreaterThan(10);
    expect(track.ground.length).toBeGreaterThan(10);
  });
});
