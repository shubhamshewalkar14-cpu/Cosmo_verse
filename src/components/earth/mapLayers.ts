import * as Cesium from 'cesium';
import { EARTH_PLACES } from '@/data/earthCities';

// Small, short-lived tool paths must be visible in the next requested frame.
// The entity batch builds asynchronously and can finish after the globe goes idle.
export function drawPath(viewer: Cesium.CesiumWidget, positions: Cesium.Cartesian3[], color: Cesium.Color, width: number) {
  const line = viewer.scene.primitives.add(new Cesium.Primitive({
    geometryInstances: new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineGeometry({
        positions, width, vertexFormat: Cesium.PolylineColorAppearance.VERTEX_FORMAT,
      }),
      attributes: { color: Cesium.ColorGeometryInstanceAttribute.fromColor(color) },
    }),
    appearance: new Cesium.PolylineColorAppearance({ translucent: false }),
    asynchronous: false,
    allowPicking: false,
  }));
  viewer.scene.requestRender();
  return () => {
    if (viewer.isDestroyed()) return;
    viewer.scene.primitives.remove(line);
    viewer.scene.requestRender();
  };
}

// GeoJSON polygons may share color properties. Scale from the original style
// so successive slider movements (including zero and reset) never compound.
const originalColors = new WeakMap<Cesium.ConstantProperty, Cesium.Color>();

function fade(property: Cesium.Property | undefined, opacity: number) {
  if (!(property instanceof Cesium.ConstantProperty)) return;
  let original = originalColors.get(property);
  if (!original) {
    const color = property.getValue();
    if (!(color instanceof Cesium.Color)) return;
    original = color;
    originalColors.set(property, original);
  }
  property.setValue(original.withAlpha(original.alpha * opacity));
}

export function setOverlayOpacity(entities: readonly Cesium.Entity[], opacity: number) {
  for (const { polygon, polyline, point, label } of entities) {
    if (polygon) {
      fade(polygon.outlineColor, opacity);
      if (polygon.material instanceof Cesium.ColorMaterialProperty) fade(polygon.material.color, opacity);
    }
    if (polyline?.material instanceof Cesium.ColorMaterialProperty) fade(polyline.material.color, opacity);
    if (point) {
      fade(point.color, opacity);
      fade(point.outlineColor, opacity);
    }
    if (label) {
      fade(label.fillColor, opacity);
      fade(label.outlineColor, opacity);
    }
  }
}

export interface CountryFeature {
  name: string;
  iso: string;
  continent: string;
  subregion: string;
  population?: string;
  popYear?: string;
  lat: number;
  lon: number;
}

export function installLayers(viewer: Cesium.CesiumWidget,
  ready: (ds: Cesium.GeoJsonDataSource, countries: CountryFeature[]) => void,
  failed: () => void) {
  // Load local Natural Earth 110m Country Boundaries (CC0 Public Domain)
  Cesium.GeoJsonDataSource.load('/data/countries.geojson', {
    stroke: Cesium.Color.fromCssColorString('#38bdf8').withAlpha(0.58),
    fill: Cesium.Color.fromCssColorString('#0ea5e9').withAlpha(0.03),
    strokeWidth: 1.2,
    clampToGround: false,
  })
    .then((ds) => {
      if (viewer.isDestroyed()) return;
      viewer.dataSources.add(ds);

      viewer.scene.requestRender();

      const parsed: CountryFeature[] = [];
      const seen = new Set<string>();
      ds.entities.values.forEach((entity) => {
        const props = entity.properties;
        if (!props) return;
        const name = String(props.NAME?.getValue() || props.ADMIN?.getValue() || '');
        if (!name || seen.has(name)) return;
        seen.add(name);
        const iso = String(props.ISO_A3?.getValue() || props.ADM0_A3?.getValue() || '');
        const continent = String(props.CONTINENT?.getValue() || 'Unknown');
        const subregion = String(props.SUBREGION?.getValue() || 'Not Available');
        const popVal = props.POP_EST?.getValue();
        const popYear = props.POP_YEAR?.getValue();
        const labelX = Number(props.LABEL_X?.getValue());
        const labelY = Number(props.LABEL_Y?.getValue());
        const lat = Number.isFinite(labelY) ? labelY : 0;
        const lon = Number.isFinite(labelX) ? labelX : 0;
        parsed.push({
          name,
          iso: iso === '-99' ? '' : iso,
          continent,
          subregion,
          population: Number.isFinite(Number(popVal)) ? Number(popVal).toLocaleString() : undefined,
          popYear: popYear ? String(popYear) : undefined,
          lat,
          lon,
        });
      });
      parsed.sort((a, b) => a.name.localeCompare(b.name));
      ready(ds, parsed);
    })
    .catch(() => {
      if (!viewer.isDestroyed()) failed();
    });

  // Add Lat/Lon graticule grid (every 30 degrees)
  const grids: Cesium.Entity[] = [];
  for (let lat = -60; lat <= 60; lat += 30) {
    const coords: number[] = [];
    for (let lon = -180; lon <= 180; lon += 10) coords.push(lon, lat);
    grids.push(
      viewer.entities.add({
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray(coords),
          width: lat === 0 ? 1.4 : 0.7,
          material: Cesium.Color.fromCssColorString(lat === 0 ? '#22d3ee' : '#38bdf8').withAlpha(lat === 0 ? 0.35 : 0.14),
        },
      })
    );
  }
  for (let lon = -180; lon < 180; lon += 30) {
    const coords: number[] = [];
    for (let lat = -85; lat <= 85; lat += 10) coords.push(lon, lat);
    grids.push(
      viewer.entities.add({
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray(coords),
          width: lon === 0 ? 1.4 : 0.7,
          material: Cesium.Color.fromCssColorString(lon === 0 ? '#22d3ee' : '#38bdf8').withAlpha(lon === 0 ? 0.32 : 0.14),
        },
      })
    );
  }


  // Add hierarchical City, Mountain, Landmark & Ocean markers
  const placeEnts: Cesium.Entity[] = EARTH_PLACES.map((place) => {
    const isOcean = place.kind === 'ocean';
    const isMountain = place.kind === 'mountain';
    const isIndia = place.country === 'India';
    const color = isOcean
      ? '#7dd3fc'
      : isMountain
        ? '#fde68a'
        : place.kind === 'landmark'
          ? '#c084fc'
          : isIndia
            ? '#22d3ee'
            : '#38bdf8';

    const maxDist = place.tier === 1 ? 35000000 : place.tier === 2 ? 9500000 : 3500000;
    // Keep the markers pickable, but reveal dense regional names as we zoom in.
    const labelDistance = isMountain ? (place.id === 'everest' ? 4500000 : 1400000)
      : isIndia && place.id !== 'mumbai' && place.id !== 'delhi' ? 2200000 : maxDist;

    const ent = viewer.entities.add({
      id: `place-${place.id}`,
      name: place.name,
      position: Cesium.Cartesian3.fromDegrees(place.lon, place.lat, isMountain ? 4000 : 0),
      point: isOcean
        ? undefined
        : {
            pixelSize: place.tier === 1 ? 6 : 5,
            color: Cesium.Color.fromCssColorString(color),
            outlineColor: Cesium.Color.fromCssColorString('#020617'),
            outlineWidth: 1.5,
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, maxDist),
          },
      label: {
        text: isOcean ? place.name.toUpperCase() : place.name,
        font: isOcean ? '600 10px "JetBrains Mono", monospace' : '500 11px "Inter", sans-serif',
        fillColor: Cesium.Color.fromCssColorString(isOcean ? '#93c5fd' : '#f1f5f9').withAlpha(isOcean ? 0.65 : 0.94),
        outlineColor: Cesium.Color.fromCssColorString('#020617'),
        outlineWidth: 2.5,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, isOcean ? 0 : -10),
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, Math.min(maxDist, labelDistance)),
      },
      properties: { placeId: place.id },
    });
    return ent;
  });
  return { grids, placeEnts };

}
