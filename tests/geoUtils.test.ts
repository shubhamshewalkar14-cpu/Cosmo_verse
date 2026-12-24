import { describe, it, expect } from 'vitest';
import { bearingToCardinal, formatCoord, haversineDistanceKm, parseLatLonInput } from '@/lib/geoUtils';
import { EARTH_PLACES } from '@/data/earthCities';

describe('Geospatial Utilities & Earth Places Catalog', () => {
  it('parses valid lat, lon coordinates and rejects out-of-range inputs', () => {
    expect(parseLatLonInput('17.6599, 75.9064')).toEqual({ lat: 17.6599, lon: 75.9064 });
    expect(parseLatLonInput('-33.8688 151.2093')).toEqual({ lat: -33.8688, lon: 151.2093 });
    expect(parseLatLonInput('95, 200')).toBeNull();
    expect(parseLatLonInput('Mumbai')).toBeNull();
  });

  it('formats coordinates and compass bearings accurately', () => {
    expect(formatCoord(19.076, 72.8777)).toContain('19.0760° N');
    expect(formatCoord(19.076, 72.8777)).toContain('72.8777° E');
    expect(bearingToCardinal(0)).toBe('N 0°');
    expect(bearingToCardinal(90)).toBe('E 90°');
  });

  it('computes realistic great-circle distance between Mumbai and Pune (~118 km)', () => {
    const d = haversineDistanceKm(19.076, 72.8777, 18.5204, 73.8567);
    expect(d).toBeGreaterThan(110);
    expect(d).toBeLessThan(130);
  });

  it('includes all requested major Indian cities', () => {
    const names = EARTH_PLACES.map((p) => p.name);
    for (const city of ['Mumbai', 'Pune', 'Solapur', 'New Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata']) {
      expect(names).toContain(city);
    }
  });
});
