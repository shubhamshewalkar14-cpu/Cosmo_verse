import { useEffect, useMemo, useState } from 'react';
import { Cartesian3, Color, ConstantPositionProperty, type CesiumWidget } from 'cesium';
import { BUNDLED_SATELLITES } from '@/data/satellites';
import { fetchSatellites } from '@/lib/apiClient';
import { useBackend } from '@/lib/backend';
import { generateSatelliteTrack, propagateSatellite } from '@/lib/satellitePropagation';
import { tleEpochMs } from '@/lib/tle';
import { formatCoord } from '@/lib/geoUtils';
import { DataBadge } from '@/components/shared/DataBadge';
import { drawPath } from './mapLayers';

interface SatellitePanelProps {
  viewer: CesiumWidget;
  follow: boolean;
  setFollow: (follow: boolean) => void;
}

export function SatellitePanel({viewer, follow, setFollow}: SatellitePanelProps) {
  const recovery = useBackend(s => s.recovery);
  const [catalog, setCatalog] = useState(BUNDLED_SATELLITES);
  const [id,setId] = useState('iss');
  const [orbit,setOrbit] = useState(true);
  const [ground,setGround] = useState(true);
  const [now,setNow] = useState(Date.now);

  useEffect(() => {
    const controller = new AbortController();
    fetchSatellites(controller.signal).then(feed => {
      if (controller.signal.aborted) return;
      // Fill gaps in partial feeds without relabelling demo elements as live.
      setCatalog([...feed.items.map(item => ({...item, provenance:feed.provenance, source:feed.source})),
        ...BUNDLED_SATELLITES.filter(b => !feed.items.some(item => item.noradId === b.noradId))]);
    });
    return () => controller.abort();
  }, [recovery]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) setNow(Date.now()); };
    const timer = window.setInterval(refresh,1000);
    document.addEventListener('visibilitychange',refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange',refresh);
    };
  }, []);

  const selected = catalog.find(s => s.id === id) ?? catalog[0];
  const position = useMemo(() => propagateSatellite(selected,new Date(now)), [selected,now]);
  const epoch = tleEpochMs(selected.tleLine1);
  const minute = Math.floor(now / 60000);
  const valid = !position.error;
  const point = useMemo(() => new ConstantPositionProperty(), []);
  useEffect(() => {
    if (!valid) return;
    const marker = viewer.entities.add({
      position:point,
      point:{color:Color.YELLOW, pixelSize:10, outlineColor:Color.BLACK, outlineWidth:2},
    });
    return () => {
      if (viewer.isDestroyed()) return;
      viewer.entities.remove(marker);
      viewer.scene.requestRender();
    };
  }, [viewer,point,valid]);

  useEffect(() => {
    if (!position.error) {
      const {longitudeDeg:lon, latitudeDeg:lat, altitudeKm} = position;
      point.setValue(Cartesian3.fromDegrees(lon,lat,altitudeKm*1000));
      if (follow) {
        viewer.camera.cancelFlight();
        const height = Math.max(altitudeKm * 1000 + 2500000, viewer.camera.positionCartographic.height);
        viewer.camera.setView({destination:Cartesian3.fromDegrees(lon,lat,height)});
      }
    }
    viewer.scene.requestRender();
  }, [viewer,point,position,follow]);

  useEffect(() => {
    if (!valid || (!orbit && !ground)) return;
    const {geodetic} = generateSatelliteTrack(selected,new Date(minute*60000),180);
    if (geodetic.length < 2) return;
    const paths: Array<() => void> = [];
    if (ground) paths.push(drawPath(viewer, geodetic.map(p => Cartesian3.fromDegrees(p.lon,p.lat)), Color.CYAN, 2));
    if (orbit) paths.push(drawPath(viewer, geodetic.map(p => Cartesian3.fromDegrees(p.lon,p.lat,p.altKm*1000)), Color.GOLD, 2));
    return () => paths.forEach(remove => remove());
  }, [viewer,selected,valid,minute,orbit,ground]);

  return <>
    <select className="w-full" aria-label="Satellite selection" value={selected.id} onChange={e => setId(e.target.value)}>
      {catalog.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
    <div className="flex gap-1">
      <button disabled={!valid && !follow} aria-pressed={follow} onClick={() => setFollow(!follow)}>{follow ? 'Following' : 'Follow'}</button>
      <button aria-pressed={orbit} onClick={() => setOrbit(v=>!v)}><span className="text-yellow-300">●</span> Orbit</button>
      <button aria-pressed={ground} onClick={() => setGround(v=>!v)}><span className="text-cyan-300">●</span> Ground</button>
    </div>
    {position.isStale && <p className="text-amber-200">Stale orbital elements (&gt;72 h). Estimates may be unreliable.</p>}
    {position.error ? <p role="alert">Position unavailable</p> : <>
      <p>Estimate · {formatCoord(position.latitudeDeg,position.longitudeDeg)}</p>
      <p className="font-mono text-cyan-200">Alt {position.altitudeKm.toFixed(1)} km · {position.velocityKms.toFixed(2)} km/s</p>
    </>}
    <p>Epoch: {Number.isFinite(epoch) ? new Date(epoch).toISOString() : 'Unknown'}</p>
    <p><DataBadge provenance={selected.provenance}/> {selected.source}</p>
    {follow && <p className="text-sky-200">Drag the globe to stop following.</p>}
  </>;
}
