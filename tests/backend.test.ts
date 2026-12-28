import { afterEach, expect, it, vi } from 'vitest';
import { monitorBackend, request, retryBackend, useBackend } from '@/lib/backend';
import { fetchNeoData } from '@/lib/apiClient';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('shares reads while allowing individual cancellation', async () => {
  const fetch = vi.fn(async () => Response.json({ok:true}));
  vi.stubGlobal('fetch', fetch);
  const a = new AbortController();
  const first = request('/api/test', {signal:a.signal});
  const second = request('/api/test');
  a.abort();
  await expect(first).rejects.toMatchObject({name:'AbortError'});
  expect(await second).toEqual({ok:true});
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('suppresses offline reads, backs off, recovers automatically and coalesces manual retry', async () => {
  vi.useFakeTimers();
  let online = false;
  const fetch = vi.fn(async () => Response.json({status:online ? 'ok' : 'offline'}));
  vi.stubGlobal('fetch', fetch);
  const stop = monitorBackend();
  try {
    await vi.advanceTimersByTimeAsync(1);
    expect(useBackend.getState().status).toBe('Service unavailable');
    expect((await fetchNeoData()).provenance).toBe('OFFLINE');
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5100);
    expect(fetch).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(9000);
    expect(fetch).toHaveBeenCalledTimes(2);
    online = true;
    await vi.advanceTimersByTimeAsync(1000);
    expect(useBackend.getState().status).toBe('API connected');
    online = false;
    await retryBackend();
    online = true;
    const retry = retryBackend();
    expect(useBackend.getState().status).toBe('Reconnecting');
    await Promise.all([retry,retryBackend()]);
    expect(useBackend.getState().recovery).toBe(2);
    expect(fetch).toHaveBeenCalledTimes(5);
  } finally { stop(); }
});
