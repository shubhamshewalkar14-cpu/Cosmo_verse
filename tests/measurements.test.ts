import { expect,it } from 'vitest';
import { measure, vertices } from '@/lib/measurements';

it('adds WGS84 segments across the date line without closing the line', () => {
  const points = [179,180,-179].map(lon => ({lat:0,lon}));
  expect(measure(points,false).metres).toBeCloseTo(222638.982,2);
  expect(measure([points[0]],false).metres).toBe(0);
});
it('closes small polygons in either winding and handles the antimeridian', () => {
  const square = [{lat:0,lon:179.5},{lat:0,lon:-179.5},{lat:1,lon:-179.5},{lat:1,lon:179.5}];
  expect(measure(square,true).squareMetres/1e6).toBeCloseTo(12308.778,2);
  expect(measure(square.reverse(),true).squareMetres/1e6).toBeCloseTo(12308.778,2);
  expect(measure(square.slice(0,2),true).squareMetres).toBe(0);
});
it('subdivides near-antipodal arcs for globe rendering', () => {
  const path = vertices([{lat:0,lon:0},{lat:0,lon:179.9999}],false);
  expect(path.length).toBeGreaterThan(4);
  expect(path.every(Number.isFinite)).toBe(true);
});
