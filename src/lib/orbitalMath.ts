// Fundamental physical constants (CODATA 2018 / IAU 2015)
export const CONSTANTS = {
  G_SI: 6.67430e-11, // m^3 kg^-1 s^-2
  C_MS: 299792458, // m/s
  SOLAR_MASS_KG: 1.98847e30, // kg
  EARTH_MASS_KG: 5.9722e24, // kg
  EARTH_GRAVITY_MS2: 9.80665, // m/s^2
  EARTH_RADIUS_KM: 6371.0, // km
  AU_KM: 149597870.7, // km
};

/**
 * Computes Schwarzschild radius: r_s = 2 * G * M / c^2
 * Returned in kilometers.
 */
export function calculateSchwarzschildRadiusKm(massSolarMasses: number): number {
  const safeMass = Math.max(0, massSolarMasses);
  const massKg = safeMass * CONSTANTS.SOLAR_MASS_KG;
  const radiusMeters = (2 * CONSTANTS.G_SI * massKg) / (CONSTANTS.C_MS * CONSTANTS.C_MS);
  return radiusMeters / 1000;
}

/**
 * Gravitational time dilation factor for a static observer at radial coordinate r > r_s:
 * dtau / dt = sqrt(1 - r_s / r)
 */
export function calculateTimeDilationFactor(radiusRatioToRs: number): number {
  if (radiusRatioToRs <= 1) return 0;
  return Math.sqrt(1 - 1 / radiusRatioToRs);
}

/**
 * Calculates weight on another celestial body given weight on Earth (in kg or lb).
 */
export function calculateBodyWeight(earthWeight: number, targetGravityMs2: number): number {
  if (earthWeight <= 0 || targetGravityMs2 < 0) return 0;
  return earthWeight * (targetGravityMs2 / CONSTANTS.EARTH_GRAVITY_MS2);
}

/**
 * Solves Kepler's Equation M = E - e * sin(E) using Newton-Raphson iterations.
 */
export function solveKeplerEquation(meanAnomalyRad: number, eccentricity: number, iterations = 6): number {
  const e = Math.min(Math.max(eccentricity, 0), 0.99);
  let E = e < 0.8 ? meanAnomalyRad : Math.PI;
  for (let i = 0; i < iterations; i++) {
    const f = E - e * Math.sin(E) - meanAnomalyRad;
    const fPrime = 1 - e * Math.cos(E);
    E -= f / fPrime;
  }
  return E;
}

/**
 * Returns 3D position on an elliptical orbit around the origin (XZ orbital plane).
 */
export function computeKeplerOrbitPosition(
  semiMajorAxis: number,
  eccentricity: number,
  inclinationDeg: number,
  meanAnomalyRad: number
): { x: number; y: number; z: number } {
  const e = Math.min(Math.max(eccentricity, 0), 0.95);
  const E = solveKeplerEquation(meanAnomalyRad, e);
  const xOrb = semiMajorAxis * (Math.cos(E) - e);
  const zOrb = semiMajorAxis * Math.sqrt(1 - e * e) * Math.sin(E);

  const inc = (inclinationDeg * Math.PI) / 180;
  return {
    x: xOrb,
    y: zOrb * Math.sin(inc),
    z: zOrb * Math.cos(inc),
  };
}

/**
 * Computes orbital velocity magnitude from the vis-viva equation (km/s):
 * v = sqrt(mu * (2/r - 1/a))
 */
export function visVivaVelocity(muKm3s2: number, radiusKm: number, semiMajorAxisKm: number): number {
  if (radiusKm <= 0 || semiMajorAxisKm <= 0) return 0;
  const term = 2 / radiusKm - 1 / semiMajorAxisKm;
  return term > 0 ? Math.sqrt(muKm3s2 * term) : 0;
}

/**
 * Generates an array of points tracing a full elliptical Keplerian orbit.
 */
export function generateOrbitPoints(
  semiMajorAxis: number,
  eccentricity: number,
  inclinationDeg: number,
  segments = 128
): Array<[number, number, number]> {
  const points: Array<[number, number, number]> = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const p = computeKeplerOrbitPosition(semiMajorAxis, eccentricity, inclinationDeg, angle);
    points.push([p.x, p.y, p.z]);
  }
  return points;
}
