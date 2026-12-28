import { afterEach, expect, it, vi } from 'vitest';
import { checkBackendHealth, fetchApod, fetchNeoData, fetchSatellites } from '@/lib/apiClient';
import { fetchExoplanets } from '@/lib/exoplanetApi';
import { BUNDLED_SATELLITES } from '@/data/satellites';

afterEach(() => { vi.unstubAllGlobals(); });

it('never claims API connectivity based on HTTP status alone', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ status: 'down' })));
  expect(await checkBackendHealth()).toEqual({ status: 'offline' });
});

it('marks API error fallbacks offline, not live or cached', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })));
  for (const response of await Promise.all([fetchApod(), fetchNeoData(), fetchSatellites(), fetchExoplanets({})])) {
    expect(response.provenance).toBe('OFFLINE');
  }
});

it('keeps a cached record distinct and normalizes legacy download-as-epoch values', async () => {
  const downloadedAt = '2026-12-24T00:00:00Z';
  const items = [{ ...BUNDLED_SATELLITES[0], epochIso: downloadedAt, downloadedAt }];
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ provenance: 'CACHED', items })));
  const feed = await fetchSatellites();
  expect(feed.provenance).toBe('CACHED');
  expect(feed.items[0].epochIso).toBe('2025-01-15T12:17:46.666Z');
  expect(feed.items[0].downloadedAt).toBe(downloadedAt);
});

it('rejects an unusable service catalog instead of rendering invalid coordinates', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ provenance: 'LIVE', items: [{}] })));
  expect((await fetchSatellites()).provenance).toBe('OFFLINE');
});
