import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/CesiumWidget/CesiumWidget.css';
import { installLayers, setOverlayOpacity, type CountryFeature } from './mapLayers';
import { MeasurePanel, type PickPoint } from './MeasurePanel';
import { SatellitePanel } from './SatellitePanel';
import { geocodePlace } from './geocoding';
import { useSettingsStore } from '@/store/useSettingsStore';
import {
  Search,
  Globe,
  RotateCcw,
  Compass,
  Navigation,
  Layers,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  X,
  Plus,
  Minus,
  MapPin,
  Orbit,
} from 'lucide-react';
import { credits, useMapImagery } from './useMapImagery';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EARTH_PLACES, type GeoPlace } from '@/data/earthCities';
import { bearingToCardinal, formatCoord, formatLocalTime, parseLatLonInput } from '@/lib/geoUtils';

// Configure Cesium static asset path copied into public/cesium/
if (typeof window !== 'undefined') {
  (window as unknown as { CESIUM_BASE_URL: string }).CESIUM_BASE_URL = '/cesium/';
}

// Session-only camera memory: no coordinates sent to the URL or storage.
let lastView: { destination: Cesium.Cartesian3; orientation: { direction: Cesium.Cartesian3; up: Cesium.Cartesian3 } } | undefined;

interface SelectedInfo {
  title: string;
  kind: string;
  subtitle: string;
  lat: number;
  lon: number;
  elevation?: string;
  population?: string;
  popRef?: string;
  timezone?: string;
  description?: string;
  source: string;
}

const GLOBE_DEFAULT_HEIGHT = 17500000;
const defaultOpacity = { Imagery: 100, Borders: 100, Cities: 100, Grid: 100 };
type Layer = keyof typeof defaultOpacity;
let lastSearchAt = 0;
let lastSelection: SelectedInfo | undefined;

export default function EarthMapExplorer() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const copyTimer = useRef<number>();
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Cesium.CesiumWidget | null>(null);
  const pick: PickPoint = useRef(null);
  const [tool, setTool] = useState<'Measure' | 'Satellites' | null>(null);
  const [layersOpen, setLayersOpen] = useState(false);
  const [opacity, setOpacity] = useState(defaultOpacity);
  const [following, setFollowing] = useState(false);
  const layersButton = useRef<HTMLButtonElement>(null);
  const countriesDsRef = useRef<Cesium.GeoJsonDataSource | null>(null);
  const gridEntitiesRef = useRef<Cesium.Entity[]>([]);
  const placeEntitiesRef = useRef<Cesium.Entity[]>([]);
  const searchPinRef = useRef<Cesium.Entity | null>(null);

  const geocode = useRef<AbortController | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [boundaryError, setBoundaryError] = useState(false);
  const [locationOpen, setLocationOpen] = useState(() => window.innerWidth >= 1024);
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showPlaces, setShowPlaces] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [onlineSearching, setOnlineSearching] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [countries, setCountries] = useState<CountryFeature[]>([]);
  const [selected, setSelected] = useState<SelectedInfo | null>(lastSelection ?? {
    title: 'Mumbai',
    kind: 'City',
    subtitle: 'Maharashtra, India',
    lat: 19.076,
    lon: 72.8777,
    population: '~12.4M city (~20.7M metro)',
    popRef: 'Census of India 2011 / UN Est.',
    timezone: 'Asia/Kolkata',
    description: 'Financial capital of India located along the Konkan coast on the Arabian Sea.',
    source: 'CosmoVerse Verified Geography Catalog',
  });
  const openLocation = (info: SelectedInfo) => {
    geocode.current?.abort();
    setLayersOpen(false);
    setFollowing(false);
    setTool(null);
    lastSelection = info;
    setGeoStatus(null);
    setSelected(info);
    setLocationOpen(true);
  };
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hud, setHud] = useState({
    lat: 20.59,
    lon: 78.96,
    altitudeKm: Math.round(GLOBE_DEFAULT_HEIGHT / 1000),
    headingDeg: 0,
  });
  const [localClockTick, setLocalClockTick] = useState(0);

  // Update local time display once per second when a city with timezone is selected
  useEffect(() => {
    if (!locationOpen || !selected?.timezone) return;
    const id = window.setInterval(() => setLocalClockTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [locationOpen, selected?.timezone]);

  // Initialize CesiumJS Viewer once
  useEffect(() => {
    if (!containerRef.current) return;
    const quality = useSettingsStore.getState().graphicsQuality;
    let renderFrame = 0;
    if (window.innerWidth < 1024) mapRef.current?.scrollIntoView({ block: 'nearest' });

    const viewer = new Cesium.CesiumWidget(containerRef.current, {
      showRenderLoopErrors: false,
      skyAtmosphere: new Cesium.SkyAtmosphere(),
      baseLayer: false,
      terrain: undefined, // Basic ellipsoid globe (zero paid Ion token required)
      requestRenderMode: true,
      // Static, unlit globe. Camera flights, tile completions and data changes request frames.
      maximumRenderTimeChange: Infinity,
    });

    // Dark cosmic background matching CosmoVerse identity
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#02040a');
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#081529');
    viewer.scene.globe.enableLighting = false;
    viewer.scene.screenSpaceCameraController.minimumZoomDistance = 1200;
    viewer.scene.screenSpaceCameraController.maximumZoomDistance = 38000000;

    // Initial view framed gracefully over India / Indian Ocean
    viewer.camera.setView(lastView ?? {
      destination: Cesium.Cartesian3.fromDegrees(76.5, 19.5, GLOBE_DEFAULT_HEIGHT),
    });

    viewerRef.current = viewer;
    // The widget pauses its clock while changed entity batches are being built.
    // Draw the newly ready borders/grid once, even when the camera stays still.
    let ready = viewer.clock.canAnimate;
    const offReady = viewer.clock.onTick.addEventListener(() => {
      if (!ready && viewer.clock.canAnimate) viewer.scene.requestRender();
      ready = viewer.clock.canAnimate;
    });
    // Cesium uses CSS pixels by default. Bound fragment work on large displays.
    const adapt = () => {
      const pixels = viewer.canvas.clientWidth * viewer.canvas.clientHeight;
      const budget = { low: 600000, medium: 1500000, high: 2600000, ultra: 4200000 }[quality];
      viewer.resolutionScale = Math.min(quality === 'low' ? 0.8 : 1, Math.sqrt(budget / Math.max(1, pixels)));
      viewer.resize();
      viewer.scene.requestRender();
    };
    const observer = new ResizeObserver(adapt);
    observer.observe(containerRef.current);
    adapt();
    const lost = () => setFailed(true);
    viewer.canvas.addEventListener('webglcontextlost', lost);
    const offError = viewer.scene.renderError.addEventListener(() => setFailed(true));


    const { grids, placeEnts } = installLayers(viewer, (ds, parsed) => {
      countriesDsRef.current = ds;
      setCountries(parsed);
    }, () => setBoundaryError(true));
    gridEntitiesRef.current = grids;
    placeEntitiesRef.current = placeEnts;

    // Click handler for places & countries
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((movement: { position: Cesium.Cartesian2 }) => {
      setSearchOpen(false);
      const hit = viewer.camera.pickEllipsoid(movement.position, viewer.scene.globe.ellipsoid);
      if (!hit) return;
      const coordinate = Cesium.Cartographic.fromCartesian(hit);
      const lat = Cesium.Math.toDegrees(coordinate.latitude);
      const lon = Cesium.Math.toDegrees(coordinate.longitude);
      setHud(prev => ({...prev,lat,lon}));
      if (pick.current) {
        pick.current({lat,lon});
        return;
      }
      const picked = viewer.scene.pick(movement.position);
      if (Cesium.defined(picked) && picked.id instanceof Cesium.Entity) {
        const entity = picked.id;
        const placeId = entity.properties?.placeId?.getValue();
        if (placeId) {
          const found = EARTH_PLACES.find((p) => p.id === placeId);
          if (found) {
            openLocation({
              title: found.name,
              kind: found.kind.charAt(0).toUpperCase() + found.kind.slice(1),
              subtitle: found.region ? `${found.region}, ${found.country}` : found.country,
              lat: found.lat,
              lon: found.lon,
              elevation: found.elevationM != null ? `${Math.round(found.elevationM).toLocaleString()} m` : undefined,
              population: found.population,
              popRef: found.populationRef,
              timezone: found.timezone,
              description: found.description,
              source: 'CosmoVerse Verified Geography Catalog',
            });
            return;
          }
        }
        // Country entity click
        const cName = entity.properties?.NAME?.getValue() || entity.properties?.ADMIN?.getValue();
        if (cName) {
          const popVal = entity.properties?.POP_EST?.getValue();
          const popYr = entity.properties?.POP_YEAR?.getValue();
          const continent = String(entity.properties?.CONTINENT?.getValue() || 'Unknown');
          const subregion = String(entity.properties?.SUBREGION?.getValue() || 'Not Available');
          openLocation({
            title: String(cName),
            kind: 'Country',
            subtitle: `${subregion} · ${continent}`,
            lat,
            lon,
            population: Number.isFinite(Number(popVal)) ? `~${Number(popVal).toLocaleString()}` : 'Not Available',
            popRef: popYr ? `Natural Earth (${popYr} est.)` : 'Natural Earth',
            description: `Selected sovereign boundary from Natural Earth 110m Public Domain dataset.`,
            source: 'Natural Earth 110m (CC0)',
          });
          return;
        }
      }
      openLocation({title:'Coordinates',kind:'Location',subtitle:formatCoord(lat,lon),lat,lon,source:'WGS84 globe intersection'});
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // Live cursor coordinates + camera altitude + compass heading
    handler.setInputAction((movement: { endPosition: Cesium.Cartesian2 }) => {
      if (viewer.isDestroyed()) return;
      const cartesian = viewer.camera.pickEllipsoid(movement.endPosition, viewer.scene.globe.ellipsoid);
      if (cartesian) {
        const carto = Cesium.Cartographic.fromCartesian(cartesian);
        cancelAnimationFrame(renderFrame);
        renderFrame = requestAnimationFrame(() => {
        setHud((prev) => ({
          ...prev,
          lat: Cesium.Math.toDegrees(carto.latitude),
          lon: Cesium.Math.toDegrees(carto.longitude),
        }));
        });
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

    const onCameraChanged = () => {
      if (viewer.isDestroyed()) return;
      const altM = viewer.camera.positionCartographic.height;
      const heading = Cesium.Math.toDegrees(viewer.camera.heading);
      setHud((prev) => ({
        ...prev,
        altitudeKm: Math.max(0, Math.round(altM / 1000)),
        headingDeg: heading,
      }));
    };
    viewer.camera.percentageChanged = 0.015;
    viewer.camera.changed.addEventListener(onCameraChanged);
    viewer.camera.moveEnd.addEventListener(onCameraChanged);
    onCameraChanged();
    const fullscreenChanged = () => {
      setIsFullscreen(document.fullscreenElement === mapRef.current);
      viewer.resize();
      viewer.scene.requestRender();
    };
    document.addEventListener('fullscreenchange', fullscreenChanged);

    return () => {
      observer.disconnect();
      offReady();
      viewer.canvas.removeEventListener('webglcontextlost', lost);
      offError();
      gridEntitiesRef.current = [];
      placeEntitiesRef.current = [];
      clearTimeout(copyTimer.current);
      geocode.current?.abort();
      lastView = {
        destination: viewer.camera.positionWC.clone(),
        orientation: { direction: viewer.camera.directionWC.clone(), up: viewer.camera.upWC.clone() },
      };
      document.removeEventListener('fullscreenchange', fullscreenChanged);
      viewer.camera.moveEnd.removeEventListener(onCameraChanged);
      countriesDsRef.current = null;
      searchPinRef.current = null;
      handler.destroy();
      cancelAnimationFrame(renderFrame);
      viewer.camera.changed.removeEventListener(onCameraChanged);
      if (!viewer.isDestroyed()) {
        viewer.destroy();
      }
      viewerRef.current = null;
    };
  }, []);

  const imagery = useMapImagery(viewerRef, opacity.Imagery / 100);

  // Toggle boundaries / grid / places
  useEffect(() => {
    const borders = countriesDsRef.current;
    if (!borders) return;
    borders.show = showBoundaries && opacity.Borders > 0;
    setOverlayOpacity(borders.entities.values, opacity.Borders / 100);
    viewerRef.current?.scene.requestRender();
  }, [showBoundaries, countries, opacity.Borders]);

  useEffect(() => {
    gridEntitiesRef.current.forEach((e) => {
      e.show = showGrid && opacity.Grid > 0;
    });
    setOverlayOpacity(gridEntitiesRef.current, opacity.Grid / 100);
    viewerRef.current?.scene.requestRender();
  }, [showGrid, opacity.Grid]);

  useEffect(() => {
    placeEntitiesRef.current.forEach((e) => {
      e.show = showPlaces && opacity.Cities > 0;
    });
    setOverlayOpacity(placeEntitiesRef.current, opacity.Cities / 100);
    viewerRef.current?.scene.requestRender();
  }, [showPlaces, opacity.Cities]);

  const flyTo = (lat: number, lon: number, rangeM = 450000, pitchDeg = -55) => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    setFollowing(false);
    const reduced = useSettingsStore.getState().reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    viewer.scene.requestRender();
    // Tilt around the selected point, not around a camera directly above it.
    const target = new Cesium.BoundingSphere(Cesium.Cartesian3.fromDegrees(lon, lat), 0);
    viewer.camera.flyToBoundingSphere(target, {
      offset: new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(pitchDeg), rangeM),
      duration: reduced ? 0 : 1.6,
    });
  };

  const dropSearchPin = (lat: number, lon: number, label: string) => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    if (searchPinRef.current) viewer.entities.remove(searchPinRef.current);
    searchPinRef.current = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(lon, lat),
      point: {
        pixelSize: 8,
        color: Cesium.Color.fromCssColorString('#22d3ee'),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
      label: {
        text: label,
        font: '600 11px "Inter", sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2.5,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -12),
      },
    });
  };

  const selectPlace = (p: GeoPlace) => {
    openLocation({
      title: p.name,
      kind: p.kind.charAt(0).toUpperCase() + p.kind.slice(1),
      subtitle: p.region ? `${p.region}, ${p.country}` : p.country,
      lat: p.lat,
      lon: p.lon,
      elevation: p.elevationM != null ? `${Math.round(p.elevationM).toLocaleString()} m` : undefined,
      population: p.population,
      popRef: p.populationRef,
      timezone: p.timezone,
      description: p.description,
      source: 'CosmoVerse Verified Geography Catalog',
    });
    const height = p.kind === 'ocean' ? 6500000 : p.kind === 'mountain' ? 650000 : p.kind === 'landmark' ? 1200000 : 320000;
    flyTo(p.lat, p.lon, height, p.kind === 'ocean' ? -88 : -50);
    setSearchOpen(false);
  };

  const selectCountry = (c: CountryFeature) => {
    openLocation({
      title: c.name,
      kind: 'Country',
      subtitle: `${c.subregion} · ${c.continent}`,
      lat: c.lat,
      lon: c.lon,
      population: c.population || 'Not Available',
      popRef: c.popYear ? `Natural Earth (${c.popYear} est.)` : 'Natural Earth',
      description: `Country boundary loaded from Natural Earth 110m Public Domain dataset.`,
      source: 'Natural Earth 110m (CC0)',
    });
    flyTo(c.lat, c.lon, 3200000, -78);
    setSearchOpen(false);
  };

  const handleOnlineGeocode = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    const directCoord = parseLatLonInput(q);
    if (directCoord) {
      dropSearchPin(directCoord.lat, directCoord.lon, formatCoord(directCoord.lat, directCoord.lon));
      flyTo(directCoord.lat, directCoord.lon, 320000, -90);
      openLocation({
        title: 'Coordinates',
        kind: 'Location',
        subtitle: formatCoord(directCoord.lat, directCoord.lon),
        lat: directCoord.lat,
        lon: directCoord.lon,
        source: 'Direct Coordinate Input',
      });
      setSearchOpen(false);
      return;
    }

    if (onlineSearching || Date.now() - lastSearchAt < 1000) {
      setGeoStatus('Please wait a second before another global search.');
      return;
    }
    lastSearchAt = Date.now();
    const controller = new AbortController();
    geocode.current = controller;
    const timeout = window.setTimeout(() => controller.abort('timeout'), 8000);
    setOnlineSearching(true);
    setGeoStatus(null);
    try {
      const rows = await geocodePlace(q, controller.signal);
      if (controller.signal.aborted) return;
      if (!rows.length) {
        setGeoStatus('No matching location found.');
      } else {
        const hit = rows[0];
        const lat = Number(hit.lat);
        const lon = Number(hit.lon);
        if (!Number.isFinite(lat + lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
          throw new Error('Invalid coordinates');
        }
        dropSearchPin(lat, lon, hit.display_name.split(',')[0]);
        flyTo(lat, lon, 260000, -52);
        openLocation({
          title: hit.display_name.split(',')[0],
          kind: hit.type ? hit.type.replace(/_/g, ' ') : 'Geocoded Place',
          subtitle: hit.display_name,
          lat,
          lon,
          source: 'Nominatim · © OpenStreetMap contributors',
        });
        setSearchOpen(false);
      }
    } catch {
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') return;
      setGeoStatus('Online geocoding unreachable; try a city, country, or lat, lon.');
    } finally {
      window.clearTimeout(timeout);
      geocode.current = null;
      setOnlineSearching(false);
    }
  };

  const handleMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation not supported by this browser.');
      return;
    }
    setGeoStatus('Requesting location permission...');
    const owner = viewerRef.current;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (owner !== viewerRef.current) return;
        const { latitude, longitude } = pos.coords;
        dropSearchPin(latitude, longitude, 'My Location');
        flyTo(latitude, longitude, 160000, -55);
        openLocation({
          title: 'My Location',
          kind: 'User Position',
          subtitle: formatCoord(latitude, longitude),
          lat: latitude,
          lon: longitude,
          source: 'Browser Geolocation API (explicit permission)',
        });
        setGeoStatus(null);
      },
      () => setGeoStatus('Location permission denied or unavailable.')
    );
  };

  const handleCopyCoords = () => {
    if (!selected) return;
    void navigator.clipboard?.writeText(`${selected.lat.toFixed(5)}, ${selected.lon.toFixed(5)}`);
    setCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement === mapRef.current) await document.exitFullscreen();
      else if (mapRef.current?.requestFullscreen) await mapRef.current.requestFullscreen();
      else setIsFullscreen(v => !v);
    } catch {
      setIsFullscreen(v => !v);
    }
  };

  const zoomBy = (factor: number) => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    const h = viewer.camera.positionCartographic.height;
    if (factor < 1) viewer.camera.zoomIn(h * 0.38);
    else viewer.camera.zoomOut(h * 0.55);
    viewer.scene.requestRender();
  };

  const localResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const places = EARTH_PLACES.filter((p) => !q || p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q)).slice(0, 6);
    const cntry = q
      ? countries.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 5)
      : [];
    return { places, countries: cntry, isCoord: Boolean(parseLatLonInput(searchQuery)) };
  }, [searchQuery, countries]);

  const overlays = {
    Borders: [showBoundaries, setShowBoundaries],
    Cities: [showPlaces, setShowPlaces],
    Grid: [showGrid, setShowGrid],
  } as const;
  const closeLayers = () => {
    setLayersOpen(false);
    layersButton.current?.focus();
  };
  const closeTool = () => {
    setFollowing(false);
    setTool(null);
  };

  if (failed) throw new Error('Earth Map WebGL rendering stopped');
  // Subtle dynamic scale bar approximation based on camera altitude
  const scaleKm = Math.max(1, Math.round(hud.altitudeKm * 0.14));

  return (
    <div ref={mapRef} data-testid="earth-map"
      onKeyDown={event => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        if (searchOpen) setSearchOpen(false);
        else if (layersOpen) closeLayers();
        else if (tool) closeTool();
      }}
      className={`earth-map overflow-hidden border border-sky-400/20 bg-[#02040a] ${isFullscreen ? 'fixed inset-0 z-50 h-dvh w-screen' : 'relative h-[calc(100dvh-145px)] min-h-[540px] w-full rounded-lg'}`}>
      {/* CesiumJS Globe Container */}
      <div ref={containerRef} className="h-full w-full" onPointerDown={() => {
        setLayersOpen(false);
        setFollowing(false);
      }} />

      {imagery.pending && <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center"><span className="glass-panel-strong rounded px-4 py-2 text-xs">Preparing globe imagery…</span></div>}
      {/* Top Left Floating Search Bar */}
      <div className="map-search absolute top-3 left-3 z-30 w-[310px] max-w-[calc(100%-24px)] space-y-1.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleOnlineGeocode();
          }}
          className="glass-panel-strong flex items-center gap-2 rounded-lg px-2.5 py-1.5 border border-sky-400/25"
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <input
            value={searchQuery}
            aria-label="Search map"
            onFocus={() => { setLayersOpen(false); setSearchOpen(true); }}
            onChange={(e) => {
              geocode.current?.abort();
              setGeoStatus(null);
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search city, country, or lat, lon..."
            className="min-w-0 flex-1 bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          {searchQuery && (
            <button type="button" aria-label="Clear map search" onClick={() => {
              geocode.current?.abort();
              setGeoStatus(null);
              setSearchQuery('');
            }} className="text-slate-400 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>

        {searchOpen && (
          <div className="glass-panel-strong max-h-64 overflow-y-auto rounded-lg border border-sky-400/25 p-1.5 text-xs space-y-0.5">
            {localResults.isCoord && (
              <button
                type="button"
                onClick={handleOnlineGeocode}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-cyan-200 hover:bg-sky-500/15"
              >
                <MapPin className="h-3.5 w-3.5" /> Fly to coordinates: {searchQuery}
              </button>
            )}
            {localResults.places.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPlace(p)}
                className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-slate-200 hover:bg-sky-500/15"
              >
                <span>{p.name}</span>
                <span className="font-mono text-[9px] text-sky-300/75">{p.country}</span>
              </button>
            ))}
            {localResults.countries.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => selectCountry(c)}
                className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-slate-200 hover:bg-sky-500/15"
              >
                <span>{c.name}</span>
                <span className="font-mono text-[9px] text-indigo-300/75">Country</span>
              </button>
            ))}
            {searchQuery.trim() && (
              <button
                type="button"
                disabled={onlineSearching}
                onClick={handleOnlineGeocode}
                className="mt-1 flex w-full items-center justify-center rounded border border-sky-400/20 bg-sky-500/10 py-1.5 font-mono text-[10px] text-sky-200 hover:bg-sky-500/20"
              >
                {onlineSearching ? 'Searching Nominatim...' : 'Search globally (OpenStreetMap Nominatim)'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="w-full py-1 text-center font-mono text-[9px] text-slate-500 hover:text-slate-300"
            >
              Close
            </button>
          </div>
        )}

        {geoStatus && (
          <div className="glass-panel rounded px-2.5 py-1 text-[10px] text-amber-200 border border-amber-400/25">
            {geoStatus}
          </div>
        )}
      </div>

      {/* Top Right Quick Controls (Imagery + Layers + Return to Solar System) */}
      <div role="group" aria-label="Map layers and fullscreen" className="map-tools absolute top-3 right-3 z-20 flex flex-wrap justify-end gap-1.5 max-w-[calc(100%-350px)]">
        {(['Measure','Satellites'] as const).map(name =>
          <Button key={name} size="sm" variant={tool === name ? 'default' : 'outline'} aria-pressed={tool === name}
            className="h-7 px-2 text-[11px]" onClick={() => {
              geocode.current?.abort();
              setSearchOpen(false);
              setLocationOpen(false);
              setLayersOpen(false);
              setFollowing(false);
              setTool(tool === name ? null : name);
            }}>{name}</Button>)}
        <Button ref={layersButton} size="sm" variant={layersOpen ? 'default' : 'outline'}
          aria-expanded={layersOpen} aria-controls="map-opacity" className="h-7 gap-1 px-2 text-[11px]"
          onClick={() => {
            setSearchOpen(false);
            setLayersOpen(v => !v);
          }}>
          <Layers size={15}/> Layers
        </Button>
        <div className="map-base glass-panel-strong flex rounded-md border border-sky-400/20 p-0.5 font-mono text-[10px]">
          {(['satellite', 'osm', 'offline'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={imagery.active === m}
              onClick={() => imagery.select(m)}
              className={`rounded px-2 py-1 uppercase ${
                imagery.active === m ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {m === 'satellite' ? 'Satellite' : m === 'osm' ? 'Street' : 'Offline'}
            </button>
          ))}
        </div>
        {(Object.keys(overlays) as (keyof typeof overlays)[]).map(name => {
          const [shown, setShown] = overlays[name];
          const visible = shown && opacity[name] > 0;
          return <Button key={name} size="sm" aria-pressed={visible} variant={visible ? 'secondary' : 'ghost'}
            className="map-overlay h-7 px-2 text-[10px]" onClick={() => {
              if (!opacity[name]) setOpacity(prev => ({ ...prev, [name]: 100 }));
              setShown(!visible);
            }}>{name}</Button>;
        })}
        <Button aria-label="Solar System" title="Solar System" size="sm" variant="outline" className="h-7 px-2 text-[10px]" onClick={() => navigate('/solar-system')}>
          <Orbit className="h-3 w-3" /> <span>Solar System</span>
        </Button>
        <Button size="sm" variant="ghost" className="h-7 px-2" onClick={toggleFullscreen} title={isFullscreen ? "Exit map fullscreen" : "Map fullscreen"}>
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </Button>
      </div>

      {layersOpen && (
        <aside id="map-opacity" aria-label="Layer opacity" className="map-instrument glass-panel-strong absolute right-3 bottom-16 z-20 space-y-2 overflow-y-auto rounded-lg p-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-sky-100">Layer opacity</h3>
            <button aria-label="Close layers" onClick={closeLayers}><X size={14}/></button>
          </div>
          {(Object.keys(opacity) as Layer[]).map(name => {
            const value = name === 'Imagery' || overlays[name][0] ? opacity[name] : 0;
            return <label key={name} className="flex items-center gap-2">
              <span className="w-14">{name}</span>
              <input type="range" min={0} max={100} step={5} className="min-w-0 flex-1 accent-sky-400"
                aria-label={name + ' opacity'} aria-valuetext={value + '%'} value={value}
                onChange={event => {
                  const percent = event.target.valueAsNumber;
                  if (name !== 'Imagery') overlays[name][1](percent > 0);
                  setOpacity(prev => ({ ...prev, [name]: percent }));
                }}/>
              <span className="w-9 text-right font-mono text-cyan-200">{value}%</span>
            </label>;
          })}
          <button onClick={() => {
            setOpacity(defaultOpacity);
            Object.values(overlays).forEach(([,setShown]) => setShown(true));
          }}>Reset opacity</button>
        </aside>
      )}

      {tool && viewerRef.current && (
        <aside hidden={layersOpen} className="map-instrument glass-panel-strong absolute right-3 bottom-16 z-20 space-y-2 overflow-y-auto rounded-lg p-3 text-xs" aria-label={tool}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-sky-100">{tool}</h3>
            <button aria-label="Close map tool" onClick={closeTool}><X size={14}/></button>
          </div>
          {tool === 'Measure' ? <MeasurePanel viewer={viewerRef.current} pick={pick}/> :
            <SatellitePanel viewer={viewerRef.current} follow={following} setFollow={setFollowing}/>}
        </aside>
      )}

      {/* Selected Location Compact Floating Panel */}
      {!layersOpen && !tool && selected && !locationOpen && (
        <button className="absolute bottom-24 right-3 z-20 glass-panel-strong rounded-md px-3 py-2 text-xs text-sky-200"
          onClick={() => setLocationOpen(true)} type="button" aria-label="Show location info">
          <MapPin className="inline h-4 w-4" /> {selected.title}
        </button>
      )}
      {!layersOpen && !tool && selected && locationOpen && (
        <aside className="map-location absolute right-3 bottom-14 z-20 w-[290px] max-w-[calc(100%-24px)] glass-panel-strong rounded-lg p-3.5 text-xs space-y-2.5 max-h-[60%] overflow-y-auto">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Badge variant="default" className="mb-1 text-[9px]">{selected.kind}</Badge>
              <h3 className="font-display text-base font-semibold text-white">{selected.title}</h3>
              <p className="text-[11px] text-sky-300/85 line-clamp-2">{selected.subtitle}</p>
            </div>
            <button type="button" onClick={() => setLocationOpen(false)} aria-label="Close location panel" className="text-slate-400 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {selected.description && <p className="text-[11px] leading-relaxed text-slate-300">{selected.description}</p>}

          <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
            <div className="col-span-2 rounded bg-slate-900/75 p-2 flex items-center justify-between">
              <span className="text-slate-200">{formatCoord(selected.lat, selected.lon)}</span>
              <button type="button" onClick={handleCopyCoords} title="Copy coordinates" className="text-sky-300 hover:text-white">
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
            {selected.population && (
              <div className="col-span-2 rounded bg-slate-900/75 p-2">
                <div className="text-[9px] text-slate-500 uppercase">Population {selected.popRef ? `(${selected.popRef})` : ''}</div>
                <div className="text-slate-100 mt-0.5">{selected.population}</div>
              </div>
            )}
            {selected.elevation && (
              <div className="rounded bg-slate-900/75 p-2">
                <div className="text-[9px] text-slate-500 uppercase">Elevation</div>
                <div className="text-amber-200 mt-0.5">{selected.elevation}</div>
              </div>
            )}
            {selected.timezone && (
              <div className={`rounded bg-slate-900/75 p-2 ${selected.elevation ? '' : 'col-span-2'}`}>
                <div className="text-[9px] text-slate-500 uppercase">Local Time ({selected.timezone})</div>
                <div className="text-cyan-300 mt-0.5" data-tick={localClockTick}>
                  {formatLocalTime(selected.timezone)}
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-1.5">
            <Button size="sm" className="h-7 flex-1 text-[10px]" onClick={() => flyTo(selected.lat, selected.lon, selected.kind === 'Country' ? 3200000 : 280000, -52)}>
              Fly to Location
            </Button>
            <Button size="sm" variant="secondary" className="h-7 text-[10px]" onClick={() => flyTo(19.5, 76.5, GLOBE_DEFAULT_HEIGHT, -90)}>
              Globe
            </Button>
          </div>
          <div className="font-mono text-[9px] text-slate-500">Source: {selected.source}</div>
        </aside>
      )}

      {/* Left Camera Controls Rail */}
      <div className="map-rail absolute left-3 z-20 flex flex-col gap-1.5">
        <div className="glass-panel-strong flex flex-col rounded-md border border-sky-400/20 overflow-hidden">
          <button type="button" onClick={() => zoomBy(0.5)} title="Zoom in" className="p-2 text-slate-200 hover:bg-sky-500/15">
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => zoomBy(2)} title="Zoom out" className="p-2 text-slate-200 hover:bg-sky-500/15 border-t border-sky-400/12">
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => flyTo(19.5, 76.5, GLOBE_DEFAULT_HEIGHT, -90)} title="Reset Globe View" className="p-2 text-slate-200 hover:bg-sky-500/15 border-t border-sky-400/12">
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => flyTo(hud.lat, hud.lon, Math.max(80000, hud.altitudeKm * 1000), -90)} title="Top-Down View" className="p-2 text-slate-200 hover:bg-sky-500/15 border-t border-sky-400/12">
            <Globe className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => flyTo(selected?.lat ?? 19.076, selected?.lon ?? 72.877, 420000, -35)} title="Perspective View" className="p-2 text-slate-200 hover:bg-sky-500/15 border-t border-sky-400/12">
            <Compass className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={handleMyLocation} title="My Location (permission required)" className="p-2 text-cyan-300 hover:bg-cyan-500/15 border-t border-sky-400/12">
            <Navigation className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Status Bar (Coordinates, Altitude, Compass, Scale & Attribution) */}
      <div className="pointer-events-none absolute inset-x-3 bottom-7 z-20 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
        <div className="glass-panel-strong rounded px-2.5 py-1 text-slate-200 flex flex-wrap items-center gap-2">
          <span>{formatCoord(hud.lat, hud.lon)}</span>
          <span className="text-slate-600">|</span>
          <span className="text-cyan-300">Alt: {hud.altitudeKm.toLocaleString()} km</span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline text-sky-200">{bearingToCardinal(hud.headingDeg)}</span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="hidden md:inline text-slate-400">~{scaleKm.toLocaleString()} km bar</span>
        </div>
        <div role="status" data-testid="map-source" className="glass-panel rounded px-2 py-1 text-[10px] text-slate-200">
          {imagery.active === 'osm'
            ? <a className="pointer-events-auto underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">{credits.osm}</a>
            : imagery.active && credits[imagery.active]}
          {imagery.pending && ' Loading imagery…'}
          {imagery.failed ? 'Imagery unavailable — select a layer to retry' : imagery.fallback && ' · Online layer unavailable'}
          {boundaryError ? ' · Borders unavailable' : showBoundaries && opacity.Borders > 0 && countries.length > 0 && ' · Natural Earth'}
        </div>
      </div>
    </div>
  );
}
