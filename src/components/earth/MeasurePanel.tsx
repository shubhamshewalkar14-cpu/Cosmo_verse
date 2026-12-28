import { useEffect, useState, type MutableRefObject } from 'react';
import { Cartesian3, Color, type CesiumWidget } from 'cesium';
import { measure, vertices, type Point } from '@/lib/measurements';
import { formatCoord } from '@/lib/geoUtils';
import { drawPath } from './mapLayers';

export type PickPoint = MutableRefObject<((p:Point) => void) | null>;

export function MeasurePanel({viewer, pick}: {viewer:CesiumWidget; pick:PickPoint}) {
  const [points, setPoints] = useState<Point[]>([]);
  const [area, setArea] = useState(false);
  const [alternate, setAlternate] = useState(false);
  const closed = area && points.length >= 3;
  useEffect(() => {
    pick.current = point => setPoints(old => {
      const last = old[old.length - 1];
      return last?.lat === point.lat && last.lon === point.lon ? old : [...old, point];
    });
    return () => { pick.current = null; };
  }, [pick]);

  useEffect(() => {
    const marks = points.map(p => viewer.entities.add({
      position: Cartesian3.fromDegrees(p.lon, p.lat, 1),
      point: {pixelSize:9, color:Color.WHITE, outlineColor:Color.DARKCYAN, outlineWidth:2},
    }));
    const removePath = points.length > 1
      ? drawPath(viewer, Cartesian3.fromDegreesArray(vertices(points, closed)), Color.CYAN, 4)
      : undefined;
    viewer.scene.requestRender();
    return () => {
      if (viewer.isDestroyed()) return;
      removePath?.();
      marks.forEach(m => viewer.entities.remove(m));
      viewer.scene.requestRender();
    };
  }, [viewer,points,closed]);

  const {metres,squareMetres} = measure(points,area);
  const value = area ? squareMetres / (alternate ? 1 : 1e6) : metres / (alternate ? 1609.344 : 1000);
  const units = area ? ['km²','m²'] : ['km','mi'];
  return <>
    <div className="flex gap-1">
      <button aria-pressed={!area} onClick={() => setArea(false)}>Distance</button>
      <button aria-pressed={area} onClick={() => setArea(true)}>Area</button>
      <select aria-label="Measurement units" value={Number(alternate)} onChange={e => setAlternate(e.target.value === '1')}>
        {units.map((u,i) => <option value={i} key={u}>{u}</option>)}
      </select>
    </div>
    <output className="block font-display text-lg text-cyan-200">
      {points.length < (area ? 3 : 2) ? 'Tap the globe to add points' :
        '≈ ' + value.toLocaleString(undefined,{maximumSignificantDigits:6}) + ' ' + units[Number(alternate)]}
    </output>
    <p>{points.length} {points.length === 1 ? 'point' : 'points'} {points.length > 0 && '· ' + formatCoord(points[points.length-1].lat, points[points.length-1].lon)}</p>
    <p className="text-slate-400">WGS84 estimate · excludes terrain. {area && 'Use 3+ points without crossing edges. Smaller region shown.'}</p>
    <div className="flex gap-1">
      <button disabled={!points.length} onClick={() => setPoints(p => p.slice(0,-1))}>Undo</button>
      <button disabled={!points.length} onClick={() => setPoints([])}>Clear measurements</button>
    </div>
  </>;
}
