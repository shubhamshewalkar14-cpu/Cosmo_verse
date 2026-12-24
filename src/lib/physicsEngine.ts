import type { SimBody, SimConfig, SimEnergy, Vec3 } from '@/types/physics';

export interface StepResult {
  bodies: SimBody[];
  collisions: number;
  energy: SimEnergy;
}

export function cloneBody(b: SimBody): SimBody {
  return {
    ...b,
    position: { ...b.position },
    velocity: { ...b.velocity },
    trail: b.trail.map((p) => ({ ...p })),
  };
}

/**
 * Computes gravitational accelerations for all bodies using softened Newtonian gravity:
 * a_i = sum_{j != i} G * m_j * (r_j - r_i) / (|r_j - r_i|^2 + eps^2)^(3/2)
 */
export function computeAccelerations(bodies: SimBody[], G: number, softening: number): Vec3[] {
  const n = bodies.length;
  const acc: Vec3[] = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0 }));
  const eps2 = softening * softening;

  for (let i = 0; i < n; i++) {
    const bi = bodies[i];
    for (let j = i + 1; j < n; j++) {
      const bj = bodies[j];
      const dx = bj.position.x - bi.position.x;
      const dy = bj.position.y - bi.position.y;
      const dz = bj.position.z - bi.position.z;
      const distSq = dx * dx + dy * dy + dz * dz + eps2;
      const invDist = 1 / Math.sqrt(distSq);
      const invDist3 = invDist * invDist * invDist;

      const fi = G * bj.mass * invDist3;
      const fj = G * bi.mass * invDist3;

      if (!bi.isFixed) {
        acc[i].x += dx * fi;
        acc[i].y += dy * fi;
        acc[i].z += dz * fi;
      }
      if (!bj.isFixed) {
        acc[j].x -= dx * fj;
        acc[j].y -= dy * fj;
        acc[j].z -= dz * fj;
      }
    }
  }
  return acc;
}

/**
 * Computes total kinetic, gravitational potential, and total mechanical energy.
 */
export function computeSystemEnergy(
  bodies: SimBody[],
  G: number,
  softening: number,
  initialTotal?: number
): SimEnergy {
  let kinetic = 0;
  let potential = 0;
  const eps2 = softening * softening;

  for (let i = 0; i < bodies.length; i++) {
    const bi = bodies[i];
    const v2 =
      bi.velocity.x * bi.velocity.x +
      bi.velocity.y * bi.velocity.y +
      bi.velocity.z * bi.velocity.z;
    kinetic += 0.5 * bi.mass * v2;

    for (let j = i + 1; j < bodies.length; j++) {
      const bj = bodies[j];
      const dx = bj.position.x - bi.position.x;
      const dy = bj.position.y - bi.position.y;
      const dz = bj.position.z - bi.position.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz + eps2);
      potential -= (G * bi.mass * bj.mass) / dist;
    }
  }

  const total = kinetic + potential;
  const ref = initialTotal !== undefined && Math.abs(initialTotal) > 1e-9 ? Math.abs(initialTotal) : 0;
  const driftPercent = ref > 0 ? ((total - initialTotal!) / ref) * 100 : 0;

  return { kinetic, potential, total, driftPercent };
}

/**
 * Resolves overlapping bodies by inelastic merging with conservation of linear momentum
 * and approximate volume conservation (r_new = cbrt(r1^3 + r2^3)).
 */
export function resolveCollisions(bodies: SimBody[], mergeEnabled: boolean): { bodies: SimBody[]; collisions: number } {
  if (!mergeEnabled || bodies.length < 2) {
    return { bodies, collisions: 0 };
  }

  const removed = new Set<number>();
  let collisions = 0;
  const next = bodies.slice();

  for (let i = 0; i < next.length; i++) {
    if (removed.has(i)) continue;
    for (let j = i + 1; j < next.length; j++) {
      if (removed.has(j)) continue;
      const a = next[i];
      const b = next[j];
      const dx = b.position.x - a.position.x;
      const dy = b.position.y - a.position.y;
      const dz = b.position.z - a.position.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const hitDist = (a.radius + b.radius) * 0.85;

      if (dist <= hitDist) {
        collisions++;
        const totalMass = a.mass + b.mass;
        const dominant = a.mass >= b.mass ? a : b;
        const mergedPos: Vec3 = {
          x: (a.position.x * a.mass + b.position.x * b.mass) / totalMass,
          y: (a.position.y * a.mass + b.position.y * b.mass) / totalMass,
          z: (a.position.z * a.mass + b.position.z * b.mass) / totalMass,
        };
        const mergedVel: Vec3 = dominant.isFixed
          ? { x: 0, y: 0, z: 0 }
          : {
              x: (a.velocity.x * a.mass + b.velocity.x * b.mass) / totalMass,
              y: (a.velocity.y * a.mass + b.velocity.y * b.mass) / totalMass,
              z: (a.velocity.z * a.mass + b.velocity.z * b.mass) / totalMass,
            };
        const mergedRadius = Math.min(3.5, Math.cbrt(a.radius ** 3 + b.radius ** 3));

        next[i] = {
          ...dominant,
          mass: totalMass,
          radius: mergedRadius,
          position: mergedPos,
          velocity: mergedVel,
          trail: dominant.trail.slice(),
        };
        removed.add(j);
      }
    }
  }

  if (collisions === 0) return { bodies, collisions: 0 };
  return {
    bodies: next.filter((_, idx) => !removed.has(idx)),
    collisions,
  };
}

/**
 * Advances the N-body simulation using the symplectic Velocity Verlet integrator:
 *   x(t+dt) = x(t) + v(t)*dt + 0.5*a(t)*dt^2
 *   a(t+dt) = accel(x(t+dt))
 *   v(t+dt) = v(t) + 0.5*(a(t) + a(t+dt))*dt
 */
export function stepVelocityVerlet(
  inputBodies: SimBody[],
  config: SimConfig,
  initialTotalEnergy?: number
): StepResult {
  const safeDt = Math.max(-0.08, Math.min(0.08, config.dt));
  const substeps = Math.max(1, Math.min(16, Math.round(config.substeps)));
  const h = safeDt / substeps;

  let bodies = inputBodies.map(cloneBody);
  let totalCollisions = 0;

  for (let s = 0; s < substeps; s++) {
    const acc0 = computeAccelerations(bodies, config.G, config.softening);

    // Update positions
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      if (b.isFixed) continue;
      b.position.x += b.velocity.x * h + 0.5 * acc0[i].x * h * h;
      b.position.y += b.velocity.y * h + 0.5 * acc0[i].y * h * h;
      b.position.z += b.velocity.z * h + 0.5 * acc0[i].z * h * h;
    }

    const acc1 = computeAccelerations(bodies, config.G, config.softening);

    // Update velocities
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      if (b.isFixed) continue;
      b.velocity.x += 0.5 * (acc0[i].x + acc1[i].x) * h;
      b.velocity.y += 0.5 * (acc0[i].y + acc1[i].y) * h;
      b.velocity.z += 0.5 * (acc0[i].z + acc1[i].z) * h;
    }

    // Handle collisions
    const col = resolveCollisions(bodies, config.mergeOnCollision);
    bodies = col.bodies;
    totalCollisions += col.collisions;
  }

  // Append trail sample once per frame step
  for (const b of bodies) {
    const last = b.trail[b.trail.length - 1];
    const shouldAdd =
      !last ||
      Math.hypot(b.position.x - last.x, b.position.y - last.y, b.position.z - last.z) > 0.08;
    if (shouldAdd) {
      b.trail.push({ ...b.position });
      if (b.trail.length > config.maxTrailLength) {
        b.trail.shift();
      }
    }
  }

  const energy = computeSystemEnergy(bodies, config.G, config.softening, initialTotalEnergy);
  return { bodies, collisions: totalCollisions, energy };
}
