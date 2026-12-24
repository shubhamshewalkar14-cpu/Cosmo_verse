import type { SimBody, SimConfig, SimMetrics } from '@/types/physics';
import { stepVelocityVerlet } from '@/lib/physicsEngine';

interface WorkerInput {
  type: 'step';
  bodies: SimBody[];
  config: SimConfig;
  initialTotalEnergy?: number;
  time: number;
  collisions: number;
}

interface WorkerOutput {
  type: 'result';
  bodies: SimBody[];
  metrics: SimMetrics;
}

self.onmessage = (event: MessageEvent<WorkerInput>) => {
  if (event.data.type !== 'step') return;
  const { bodies, config, initialTotalEnergy, time, collisions } = event.data;
  const res = stepVelocityVerlet(bodies, config, initialTotalEnergy);
  const out: WorkerOutput = {
    type: 'result',
    bodies: res.bodies,
    metrics: {
      time: time + config.dt,
      energy: res.energy,
      collisions: collisions + res.collisions,
      bodyCount: res.bodies.length,
    },
  };
  self.postMessage(out);
};
