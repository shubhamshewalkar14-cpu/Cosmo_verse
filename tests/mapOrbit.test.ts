import { expect,it } from 'vitest';
import { BUNDLED_SATELLITES } from '@/data/satellites';
import { generateSatelliteTrack, propagateSatellite } from '@/lib/satellitePropagation';

it('uses uncompressed SGP4 altitudes and Earth-fixed coordinates on the globe', () => {
  for (const record of BUNDLED_SATELLITES) {
    const date = new Date(record.epochIso);
    const position = propagateSatellite(record,date);
    const {geodetic,orbit} = generateSatelliteTrack(record,date,24);
    expect(geodetic).toHaveLength(25);
    expect(geodetic.length).toBe(orbit.length);
    expect(geodetic[0]).toEqual({lat:position.latitudeDeg,lon:position.longitudeDeg,altKm:position.altitudeKm});
    expect(geodetic.every(p => Math.abs(p.lat)<=90 && Math.abs(p.lon)<=180 && p.altKm>0)).toBe(true);
  }
});
