import { create } from 'zustand';
import type { BackendHealth } from '@/types/api';

const base = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(/\/$/, '');
type Status = 'Checking API' | 'API connected' | 'Reconnecting' | 'Service unavailable';
export const useBackend = create<{ status: Status; recovery: number }>(() => ({
  status: 'Checking API', recovery: 0,
}));

type Flight = { controller: AbortController; users: number; result: Promise<unknown> };
const flights = new Map<string, Flight>();
let failures = 0;
// HTTP 503 on health can coexist with a working catalog. Network failures
// block all reads; HTTP degradation blocks only services that also failed.
class HttpError extends Error {}
let degraded = false;
const unavailable = new Set<string>();
let nextProbe = 0;
let monitor: AbortController | undefined;
let timer: number | undefined;
let probe: Promise<void> | undefined;

// Only share reads. Cancelling one subscriber must not cancel another's request.
export async function request<T>(path: string, options: RequestInit = {}, timeout = 4500): Promise<T> {
  const signal = options.signal;
  signal?.throwIfAborted();
  const health = path === '/api/health';
  const service = path.split('?')[0];
  if (!health && failures && (!degraded || unavailable.has(service))) throw new Error('Backend offline');
  const shared = !options.method || options.method === 'GET';
  let flight = shared ? flights.get(path) : undefined;
  if (!flight) {
    const controller = new AbortController();
    const deadline = window.setTimeout(() => controller.abort(), timeout);
    const result = Promise.resolve().then(async () => {
      controller.signal.throwIfAborted();
      const response = await fetch(base + path, { ...options, signal: controller.signal });
      if (!response.ok) throw new HttpError('HTTP ' + response.status);
      return response.json();
    }).catch(error => {
      if (!health && monitor && flight?.users) unavailable.add(service);
      // Endpoint HTTP errors don't prove the whole API is down.
      if (!health && !failures && monitor && (error instanceof TypeError || controller.signal.aborted)
          && flight?.users) void retryBackend();
      throw error;
    }).finally(() => {
      clearTimeout(deadline);
      if (flights.get(path) === flight) flights.delete(path);
    });
    flight = { controller, result, users: 0 };
    if (shared) flights.set(path, flight);
  }
  const entry = flight;
  entry.users++;
  let cancel: () => void = () => {};
  const aborted = new Promise<never>((_, reject) => {
    cancel = () => reject(signal?.reason);
    signal?.addEventListener('abort', cancel, { once: true });
  });
  try {
    return await Promise.race([entry.result, aborted]) as T;
  } finally {
    signal?.removeEventListener('abort', cancel);
    if (--entry.users === 0 && signal?.aborted) {
      if (flights.get(path) === entry) flights.delete(path);
      entry.controller.abort();
    }
  }
}

export async function checkBackendHealth(signal?: AbortSignal): Promise<BackendHealth> {
  try {
    const data = await request<{
      status: string; service: string; gemini_configured: boolean; nasa_configured: boolean;
      database_connected: boolean; timestamp: string;
    }>('/api/health', { signal }, 2500);
    if (!signal?.aborted) degraded = false;
    if (data.status === 'ok') return {
      status: 'ok', service: data.service, geminiConfigured: data.gemini_configured,
      nasaConfigured: data.nasa_configured, databaseConnected: data.database_connected, timestamp: data.timestamp,
    };
  } catch (error) {
    if (!signal?.aborted) degraded = error instanceof HttpError;
  }
  return { status: 'offline' };
}

function schedule() {
  clearTimeout(timer);
  if (!document.hidden && monitor && !probe) {
    timer = window.setTimeout(retryBackend, Math.max(0, nextProbe - Date.now()));
  }
}

export function retryBackend() {
  const owner = monitor;
  if (!owner || probe) return probe;
  clearTimeout(timer);
  if (failures) useBackend.setState({status: 'Reconnecting'});
  probe = checkBackendHealth(owner.signal).then(({status}) => {
    if (owner.signal.aborted) return;
    if (status === 'ok') unavailable.clear();
    const recovered = failures > 0 && status === 'ok';
    failures = status === 'ok' ? 0 : failures + 1;
    nextProbe = Date.now() + (failures ? Math.min(120000, 5000 * 2 ** (failures - 1)) : 30000);
    useBackend.setState(s => ({
      status: failures ? 'Service unavailable' : 'API connected',
      recovery: s.recovery + Number(recovered),
    }));
    probe = undefined;
    schedule();
  });
  return probe;
}

export function monitorBackend() {
  const owner = monitor = new AbortController();
  document.addEventListener('visibilitychange', schedule, {signal: owner.signal});
  window.addEventListener('online', retryBackend, {signal: owner.signal});
  schedule();
  return () => {
    owner.abort();
    clearTimeout(timer);
    probe = monitor = undefined;
    if (failures) useBackend.setState({status:'Service unavailable'});
  };
}
