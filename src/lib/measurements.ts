import { Geodesic } from 'geographiclib-geodesic';

export type Point = {lat:number; lon:number};

// WGS84 shortest geodesics, not distances in projected screen coordinates.
export function measure(points: Point[], area: boolean) {
  const polygon = Geodesic.WGS84.Polygon(!area);
  for (const {lat, lon} of points) polygon.AddPoint(lat, lon);
  const result = polygon.Compute(false, true);
  return { metres: result.perimeter, squareMetres: Math.abs(result.area ?? 0) };
}

// Split long arcs before giving them to Cesium, whose own inverse solver
// cannot interpolate nearly antipodal endpoints.
export function vertices(points: Point[], close: boolean) {
  const path = close && points.length >= 3 ? [...points, points[0]] : points;
  const result: number[] = [];
  path.forEach(({lat,lon}, i) => {
    if (i) {
      const a = path[i-1];
      const line = Geodesic.WGS84.InverseLine(a.lat, a.lon, lat, lon);
      const count = Math.ceil(line.s13 / 5000000);
      for (let j=1; j<count; j++) {
        const p = line.Position(line.s13 * j/count);
        result.push(p.lon2!, p.lat2!);
      }
    }
    result.push(lon,lat);
  });
  return result;
}
