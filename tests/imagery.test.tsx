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
  const layers: { alpha: number }[] = [];
  const imageryLayers = {
    get length() { return layers.length; },
    get: (index: number) => layers[index],
    removeAll: vi.fn(() => { layers.length = 0; }),
    addImageryProvider: vi.fn(() => {
      const imagery = { alpha: 1 };
      layers.push(imagery);
      return imagery;
    }),
  };
  const viewer = { isDestroyed: () => false, imageryLayers, scene: { requestRender: vi.fn() } };
  const ref = { current: viewer as unknown as Viewer };
  return { ...renderHook((opacity: number) => useMapImagery(ref, opacity), {
    wrapper: StrictMode, initialProps: 1,
  }), ...viewer };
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

it('adjusts the existing layer without requests and retains opacity after fallback', async () => {
  const satellite = layer();
  providers.esri.mockResolvedValue(satellite);
  const map = mount();
  await waitFor(() => expect(map.result.current.active).toBe('satellite'));
  map.rerender(0.45);
  expect(map.imageryLayers.get(0).alpha).toBe(0.45);
  expect(providers.esri).toHaveBeenCalledTimes(1);
  expect(map.imageryLayers.addImageryProvider).toHaveBeenCalledTimes(1);
  await act(async () => { satellite.errorEvent.addEventListener.mock.calls[0][0](); });
  expect(map.result.current.active).toBe('offline');
  expect(map.imageryLayers.get(0).alpha).toBe(0.45);
  map.unmount();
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

it('reuses the local image on repeated fallback but releases failed providers for retry', async () => {
  const offline = layer();
  providers.local.mockResolvedValue(offline);
  providers.esri.mockRejectedValue(new Error('No connection'));
  const map = mount();
  await waitFor(() => expect(map.result.current.active).toBe('offline'));
  await act(async () => map.result.current.select('satellite'));
  expect(map.result.current.active).toBe('offline');
  expect(providers.local).toHaveBeenCalledTimes(1);
  await act(async () => { offline.errorEvent.addEventListener.mock.calls[1][0](); });
  expect(map.result.current.failed).toBe(true);
  await act(async () => map.result.current.select('offline'));
  expect(providers.local).toHaveBeenCalledTimes(2);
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
