# CosmoVerse – Architecture Documentation

## System Overview

CosmoVerse uses an **offline-first, decoupled full-stack architecture**:

```
┌──────────────────────────────────────────────────────────┐
│  React 18 + TypeScript + Vite Frontend (SPA)             │
│  ├─ Lazy-loaded routes (16 modules + Landing)            │
│  ├─ Three.js / React Three Fiber / Postprocessing        │
│  ├─ Procedural PBR Canvas Texture Engine (zero CDN deps) │
│  ├─ Velocity Verlet N-Body Web Worker                    │
│  ├─ Satellite.js SGP4 Orbital Propagator                 │
│  ├─ Zustand (persisted settings, navigation, progress)     │
│  └─ API Client (timeout + seamless offline fallback)     │
└──────────────────────────┬───────────────────────────────┘
                           │ HTTP / JSON (CORS-restricted)
┌──────────────────────────▼───────────────────────────────┐
│  Python FastAPI Backend                                  │
│  ├─ Rate-limit middleware + TTL in-memory cache          │
│  ├─ Pydantic v2 validation                               │
│  ├─ NASA APOD & NeoWs service (3.5 s upstream budget)    │
│  ├─ CelesTrak GP/TLE service (3.5 s per request)        │
│  ├─ Gemini AI tutor service (with offline knowledge)     │
│  └─ SQLAlchemy ORM → PostgreSQL (SQLite dev fallback)    │
└──────────────────────────────────────────────────────────┘
```

## Frontend Design Decisions

- **Rendering & Memory Management**: Custom shaders (`SunMesh`, `PlanetMesh` Fresnel atmosphere, `BlackHoleScene` accretion disk & lensing halo), `InstancedMesh` for the Asteroid Belt, and buffer geometries/materials explicitly dispose on unmount.
- **Adaptive Performance**: Four graphics presets (`low`, `medium`, `high`, `ultra`) dynamically adjust DPR, star counts, galaxy density, asteroid instances, sphere tessellation, and bloom post-processing.
- **Physics Separation**: N-body gravitational integration (`src/lib/physicsEngine.ts`) runs inside `src/workers/gravityWorker.ts` using fixed-timestep sub-stepped **Velocity Verlet** integration with gravitational softening `ε` to prevent numerical singularities.
- **WebGL Fallback**: `WebGLBoundary` detects WebGL availability and catches runtime rendering errors gracefully so all data panels, calculators, encyclopedia, and chat remain accessible.

## V3.2 reliability and route ownership

- The shell stays mounted during route changes. Each route has a keyed error boundary. A lazy instance lives above its own Suspense fallback; a failed import stays failed until remount. Retry remounts, while Reload Module explicitly refreshes the document (important when browsers cache a failed import).
- Sidebar groups and command search share destinations. Earth Map is a query mode of Planet Explorer, not a second page. Local navigation preferences retain five destination visits and five submitted search terms, independently of scientific progress.
- The backend client shares in-flight GETs by endpoint and query with per-caller cancellation. One shell monitor owns health probes: 30 s healthy, 5/10/20/40/80/120 s after failures, paused when hidden. Transport outages suppress service calls. A health HTTP failure permits individually working services; failed services are suppressed. Recovery invalidates mounted data consumers. POSTs are never replayed.
- Data badges reflect response provenance, not health. Offline fallbacks use packaged records; cached responses originate from the backend.
- Rollup uses the actual import graph. Planet Details and the CesiumWidget globe are separate dynamic imports. The globe owns request-render mode, resolution budgets, layers, input listeners and disposal. Only the camera and selected location survive in same-tab module memory.
- Opacity changes update the current imagery layer or the original Cesium color properties in place. The imagery hook applies the latest opacity when a provider resolves. Opening Layers leaves the active tool mounted so an unfinished measurement survives adjustments.
- Measurement uses GeographicLib on WGS84. The drawing subdivides long geodesics before Cesium interpolation; intermediate vertices never change the measured endpoints. Tool paths use synchronous Cesium primitives so an idle, request-render globe displays edits without waiting for camera movement.
- Satellite Tracker and Earth Map share SGP4 propagation. The map uses Earth-fixed geodetic samples at physical heights, not the Three.js scene's compressed radii. While the panel is open, the marker updates once per visible second and paths refresh each minute. Closing removes markers, paths, subscriptions and the timer.

## Security Practices

- No private API keys exist in frontend source or `VITE_*` variables.
- Backend validates inputs via Pydantic, enforces per-IP rate limiting, applies explicit CORS origins, and sets HTTP timeouts on outbound API calls.
- Core exploration features require zero user registration.

## Release topology

Vercel serves the Vite output, including local Cesium assets, and rewrites top-level browser routes to the SPA entry point. Hashed assets are immutable; the HTML entry and unversioned Cesium files are not. The frontend API origin is compiled in, not discovered at runtime.

Render starts one Uvicorn process from `backend`. Its explicit origin list controls browser reads. `PUBLIC_DEPLOYMENT=true` leaves the demo user router unregistered: there is no user ownership check in that local API. Quizzes and bookmarks in the UI use browser state. Public catalogs and chat remain anonymous. Rate limits, the catalog synchronization guard and response caches are process-local, not distributed protections. Even a manual exoplanet refresh shares the one-minute attempt cooldown; queries retain the last snapshot during a sync. Database connectivity is reported separately from the health endpoint's HTTP status.
