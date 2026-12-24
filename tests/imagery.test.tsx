import { StrictMode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Viewer } from 'cesium';
import { useMapImagery } from '@/components/earth/useMapImagery';

const providers = vi.hoisted(() => ({ esri: vi.fn(), local: vi.fn() }));
vi.mock('cesium', () => ({
  ArcGisMapServerImageryProvider: { fromUrl: providers.esri },
  SingleTileImageryProvider: { fromUrl: providers.local },
}));

function layer() {
  const detach = vi.fn();
  const addEventListener = vi.fn((_callback: () => void) => detach);
  return { errorEvent: { addEventListener }, detach };
}

function mount() {
  const imageryLayers = { removeAll: vi.fn(), addImageryProvider: vi.fn() };
  const viewer = { isDestroyed: () => false, imageryLayers, scene: { requestRender: vi.fn() } };
  const ref = { current: viewer as unknown as Viewer };
  return { ...renderHook(() => useMapImagery(ref), { wrapper: StrictMode }), ...viewer };
}

beforeEach(() => {
  vi.resetAllMocks();
  providers.local.mockResolvedValue(layer());
});

it('initializes once in StrictMode, detaches listeners and destroys superseded layers', async () => {
  const satellite = layer();
  const offline = layer();
  providers.esri.mockResolvedValue(satellite);
  providers.local.mockResolvedValue(offline);
  const map = mount();
  await waitFor(() => expect(map.result.current.active).toBe('satellite'));
  expect(providers.esri).toHaveBeenCalledTimes(1);
  expect(satellite.errorEvent.addEventListener).toHaveBeenCalledTimes(1);
  await act(async () => { satellite.errorEvent.addEventListener.mock.calls[0][0](); });
  expect(map.result.current.active).toBe('offline');
  expect(map.result.current.fallback).toBe(true);
  expect(satellite.detach).toHaveBeenCalledTimes(1);
  expect(map.imageryLayers.removeAll).toHaveBeenLastCalledWith(true);
  expect(map.scene.requestRender).toHaveBeenCalledTimes(2);
  map.unmount();
  expect(offline.detach).toHaveBeenCalledTimes(1);
});

it('does not let a slow provider overwrite a newer choice', async () => {
  let finish!: (value: ReturnType<typeof layer>) => void;
  providers.esri.mockReturnValue(new Promise(resolve => { finish = resolve; }));
  const map = mount();
  await waitFor(() => expect(providers.esri).toHaveBeenCalledTimes(1));
  await act(async () => map.result.current.select('offline'));
  await act(async () => finish(layer()));
  expect(map.result.current.active).toBe('offline');
  expect(map.imageryLayers.addImageryProvider).toHaveBeenCalledTimes(1);
  map.unmount();
});

it('times out a stalled provider without leaving its timer running', async () => {
  vi.useFakeTimers();
  try {
    providers.esri.mockReturnValue(new Promise(() => {}));
    const map = mount();
    await act(async () => { await vi.advanceTimersByTimeAsync(8001); });
    expect(map.result.current.active).toBe('offline');
    map.unmount();
    expect(vi.getTimerCount()).toBe(0);
  } finally { vi.useRealTimers(); }
});
