# CosmoVerse Roadmap

## V3.1 — Stability, Accuracy and Performance
- Correct TLE epoch parsing, independent download timestamps, offline provenance and truthful source attribution.
- Restore URL-authoritative Earth/planet routing, retained map camera, mobile navigation and accessible simulation control sheets.
- Request Cesium frames on demand, isolate inactive Three.js canvases, and cancel stale imagery and geocoder work.
- CI runs strict TypeScript project references, ESLint, Vitest, production builds, browser tests, and FastAPI tests.

## V3.2 — Frozen release candidate

[Validation evidence and release gates](./COSMOVERSE_V3.2_REPORT.md). Scope is frozen; no automatic rollout.
- Lazy-load Cesium separately from planet charts and Three.js. Profile cold routes with [the production profiler](./scripts/profile-map.mjs).
- Share backend reads, back off during outages, refresh after recovery and isolate route failures.
- Group navigation, remember favorites and recent visits, and add keyboard and touch destination search.
- Earth Map: adjust layer opacity, measure WGS84 paths and polygons, inspect coordinates, and follow SGP4 estimates with orbit and ground tracks.
- Center camera presets on the selected location and keep the map toolbar accessible on small screens.

## V4.0 — New exploration experiences (planned; not part of V3.2)
- Universe Zoom across Earth, the Solar System, the Milky Way and observable universe.
- Live Night Sky, location-aware constellations and planet visibility.
- Guided learning missions, challenges and achievements.

## Future
- Validate rendering and touch interaction on physical devices. Evaluate optional terrain data and weather layers while keeping offline mode independent of third-party credentials.
- Optional user accounts and cloud-synced sandbox experiments.
- Continue scientific provenance, licensing and dependency reviews.
