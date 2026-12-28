import * as satellite from 'satellite.js';
import type { SatellitePosition, SatelliteRecord } from '@/types/satellite';
import { tleEpochMs } from '@/lib/tle';

export const SCENE_EARTH_RADIUS = 2.0;
const EARTH_RADIUS_KM = 6371.0;

/**
 * Converts geodetic latitude/longitude/altitude into Three.js Y-up right-handed coordinates.
 */
export function geodeticToScenePosition(latDeg: number, lonDeg: number, altKm: number): { x: number; y: number; z: number } {
  const latRad = (latDeg * Math.PI) / 180;
  const lonRad = (lonDeg * Math.PI) / 180;
  // Slightly compress high altitudes visually so LEO/MEO remain legible alongside Earth
  const visualAlt = altKm < 2500
    ? (altKm / EARTH_RADIUS_KM) * SCENE_EARTH_RADIUS * 1.65
    : 0.65 + Math.log10(altKm / 2000 + 1) * 1.9;
  const r = SCENE_EARTH_RADIUS + Math.max(0.08, visualAlt);

  return {
    x: r * Math.cos(latRad) * Math.cos(lonRad),
    y: r * Math.sin(latRad),
    z: -r * Math.cos(latRad) * Math.sin(lonRad),
  };
}

/**
 * Propagates a satellite's TLE using SGP4 at the given Date.
 * Falls back gracefully and marks stale orbital elements clearly.
 */
export function propagateSatellite(record: SatelliteRecord, date: Date): SatellitePosition {
  const epochMs = tleEpochMs(record.tleLine1);
  const ageHours = Number.isFinite(epochMs) ? Math.abs(date.getTime() - epochMs) / 3600000 : 999;
  const isStale = ageHours > 72; // Standard TLE validity degrades notably after ~3 days

  try {
    if (!Number.isFinite(epochMs)) throw new Error('Invalid orbital epoch');
    const satrec = satellite.twoline2satrec(record.tleLine1, record.tleLine2);
    const posVel = satellite.propagate(satrec, date);

    if (
      !posVel.position ||
      typeof posVel.position === 'boolean' ||
      !posVel.velocity ||
      typeof posVel.velocity === 'boolean'
    ) {
      throw new Error('SGP4 propagation returned invalid state vector');
    }

    const gmst = satellite.gstime(date);
    const gd = satellite.eciToGeodetic(posVel.position, gmst);
    const latitudeDeg = satellite.degreesLat(gd.latitude);
    const longitudeDeg = satellite.degreesLong(gd.longitude);
    const altitudeKm = gd.height;
    const velocityKms = Math.hypot(posVel.velocity.x, posVel.velocity.y, posVel.velocity.z);
    if (![latitudeDeg, longitudeDeg, altitudeKm, velocityKms].every(Number.isFinite) ||
        altitudeKm <= 0 || !(satrec.no > 0)) throw new Error('Invalid satellite state');
    // mean motion is in radians/min in satrec.no
    const orbitalPeriodMin = (2 * Math.PI) / satrec.no;
    const scene = geodeticToScenePosition(latitudeDeg, longitudeDeg, altitudeKm);

    return {
      id: record.id,
      name: record.name,
      category: record.category,
      latitudeDeg,
      longitudeDeg,
      altitudeKm,
      velocityKms,
      orbitalPeriodMin,
      ...scene,
      isStale,
      ageHours,
    };
  } catch (err) {
    return {
      id: record.id,
      name: record.name,
      category: record.category,
      latitudeDeg: 0,
      longitudeDeg: 0,
      altitudeKm: 0,
      velocityKms: 0,
      orbitalPeriodMin: 0,
      x: SCENE_EARTH_RADIUS + 0.3,
      y: 0,
      z: 0,
      isStale: true,
      ageHours,
      error: err instanceof Error ? err.message : 'Propagation failed',
    };
  }
}

/**
 * Generates an orbital ring and ground track points for one orbital period.
 */
export function generateSatelliteTrack(
  record: SatelliteRecord,
  startDate: Date,
  samples = 96
){
  const geodetic: Array<{lat:number; lon:number; altKm:number}> = [];
  const orbit: Array<[number, number, number]> = [];
  const ground: Array<[number, number, number]> = [];

  try {
    const satrec = satellite.twoline2satrec(record.tleLine1, record.tleLine2);
    const periodMin = satrec.no > 0 ? Math.min(760, (2 * Math.PI) / satrec.no) : 92;

    for (let i = 0; i <= samples; i++) {
      const t = new Date(startDate.getTime() + (i / samples) * periodMin * 60 * 1000);
      const pv = satellite.propagate(satrec, t);
      if (!pv.position || typeof pv.position === 'boolean') continue;
      const gmst = satellite.gstime(t);
      const gd = satellite.eciToGeodetic(pv.position, gmst);
      const lat = satellite.degreesLat(gd.latitude);
      const lon = satellite.degreesLong(gd.longitude);
      const alt = gd.height;
      if (!Number.isFinite(lat + lon + alt) || alt <= 0) continue;
      geodetic.push({lat,lon,altKm:alt});
      const pOrbit = geodeticToScenePosition(lat, lon, alt);
      const pGround = geodeticToScenePosition(lat, lon, 15);
      // Scale ground point onto Earth surface slightly raised
      const gLen = Math.hypot(pGround.x, pGround.y, pGround.z) || 1;
      const gScale = (SCENE_EARTH_RADIUS + 0.025) / gLen;
      orbit.push([pOrbit.x, pOrbit.y, pOrbit.z]);
      ground.push([pGround.x * gScale, pGround.y * gScale, pGround.z * gScale]);
    }
  } catch {
    // Return empty arrays on invalid TLE
  }

  return { orbit, ground, geodetic };
}
