import { useEffect, useRef, useState, type RefObject } from 'react';
import * as Cesium from 'cesium';

type Source = 'satellite' | 'osm' | 'offline';
export const credits = {
  satellite: 'Satellite · Esri World Imagery',
  osm: 'Street · © OpenStreetMap contributors',
  offline: 'Offline · Solar System Scope 2K (CC BY 4.0)',
};

async function providerFor(source: Source): Promise<Cesium.ImageryProvider> {
  if (source === 'offline') {
    return Cesium.SingleTileImageryProvider.fromUrl('/textures/2k_earth_daymap.jpg');
  }
  if (source === 'osm') {
    return new Cesium.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' });
  }
  return Cesium.ArcGisMapServerImageryProvider.fromUrl(
    'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
    { enablePickFeatures: false }
  );
}

// Register after the viewer setup effect. A single owner swaps and destroys layers.
export function useMapImagery(ref: RefObject<Pick<Cesium.CesiumWidget, 'isDestroyed' | 'scene' | 'imageryLayers'>>, opacity = 1) {
  const [request, setRequest] = useState<{ source: Source; fallback: boolean }>({
    source: 'satellite', fallback: false,
  });
  const [active, setActive] = useState<Source | null>(null);
  const [failed, setFailed] = useState(false);
  const alpha = useRef(opacity);
  const offline = useRef<Cesium.ImageryProvider>();

  // Do not re-request tiles when changing opacity. A pending provider must
  // also inherit the latest setting, even after an online-to-offline swap.
  useEffect(() => {
    alpha.current = opacity;
    const viewer = ref.current;
    if (!viewer || viewer.isDestroyed() || !viewer.imageryLayers.length) return;
    viewer.imageryLayers.get(0).alpha = opacity;
    viewer.scene.requestRender();
  }, [ref, opacity]);

  useEffect(() => {
    const viewer = ref.current;
    if (!viewer || viewer.isDestroyed()) return;
    const { source } = request;
    let cancelled = false;
    let offError: (() => void) | undefined;
    const fallback = () => {
      if (cancelled || viewer.isDestroyed()) return;
      cancelled = true;
      offError?.();
      offError = undefined;
      setActive(null);
      if (source !== 'offline') setRequest({ source: 'offline', fallback: true });
      else {
        offline.current = undefined;
        viewer.imageryLayers.removeAll(true);
        viewer.scene.requestRender();
        setFailed(true);
      }
    };
    const timer = window.setTimeout(fallback, 8000);
    // React StrictMode can clean up a mount before this microtask runs.
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      // Switching to a network layer should not require decoding the same 2K
      // image again if tiles fail. Keep one provider for this map mount only.
      const provider = source === 'offline' && offline.current ? offline.current : await providerFor(source);
      if (cancelled || viewer.isDestroyed()) return;
      if (source === 'offline') offline.current = provider;
      window.clearTimeout(timer);
      viewer.imageryLayers.removeAll(true);
      viewer.imageryLayers.addImageryProvider(provider).alpha = alpha.current;
      offError = provider.errorEvent.addEventListener(() => {
        // Don't mutate Cesium's layer collection during tile traversal.
        queueMicrotask(fallback);
      });
      setActive(source);
      viewer.scene.requestRender();
    }).catch(fallback);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      offError?.();
    };
  }, [ref, request]);

  function select(source: Source) {
    if (request.source === source && !failed) return;
    setFailed(false);
    setRequest({ source, fallback: false });
  }

  return { active, select, pending: !failed && active !== request.source,
    fallback: request.fallback, failed };
}
