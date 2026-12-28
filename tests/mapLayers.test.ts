import { Color, ColorMaterialProperty, ConstantProperty, Entity } from 'cesium';
import { expect, it } from 'vitest';
import { setOverlayOpacity } from '@/components/earth/mapLayers';

it('restores the original style after repeated opacity changes on shared GeoJSON colors', () => {
  const outline = new ConstantProperty(Color.SKYBLUE.withAlpha(0.58));
  const fill = new ColorMaterialProperty(Color.CYAN.withAlpha(0.03));
  const borders = [1, 2].map(() => new Entity({
    polygon: { outlineColor: outline, material: fill },
  }));
  setOverlayOpacity(borders, 0.5);
  expect(outline.getValue().alpha).toBeCloseTo(0.29);
  expect(fill.color?.getValue().alpha).toBeCloseTo(0.015);
  setOverlayOpacity(borders, 0);
  expect(outline.getValue().alpha).toBe(0);
  setOverlayOpacity(borders, 1);
  expect(outline.getValue().alpha).toBeCloseTo(0.58);
  expect(fill.color?.getValue().alpha).toBeCloseTo(0.03);
});
