# CosmoVerse – Architecture Documentation

## System Overview

CosmoVerse uses an **offline-first, decoupled full-stack architecture**:

```
┌──────────────────────────────────────────────────────────┐
│  React 18 + TypeScript + Vite Frontend (SPA)             │
│  ├─ Lazy-loaded routes (12 modules + Landing)            │
│  ├─ Three.js / React Three Fiber / Postprocessing        │
│  ├─ Procedural PBR Canvas Texture Engine (zero CDN deps) │
│  ├─ Velocity Verlet N-Body Web Worker                    │
│  ├─ Satellite.js SGP4 Orbital Propagator                 │
│  ├─ Zustand (persisted settings, explorer, progress)     │
│  └─ API Client (timeout + seamless offline fallback)     │
└──────────────────────────┬───────────────────────────────┘
                           │ HTTP / JSON (CORS-restricted)
┌──────────────────────────▼───────────────────────────────┐
│  Python FastAPI Backend                                  │
│  ├─ Rate-limit middleware + TTL in-memory cache          │
│  ├─ Pydantic v2 validation                               │
│  ├─ NASA APOD & NeoWs service (httpx, 6s timeout)        │
│  ├─ CelesTrak GP/TLE service (httpx, 6s timeout)         │
│  ├─ Gemini AI tutor service (with offline knowledge)     │
│  └─ SQLAlchemy ORM → PostgreSQL (SQLite dev fallback)    │
└──────────────────────────────────────────────────────────┘
```

## Frontend Design Decisions

- **Rendering & Memory Management**: Custom shaders (`SunMesh`, `PlanetMesh` Fresnel atmosphere, `BlackHoleScene` accretion disk & lensing halo), `InstancedMesh` for the Asteroid Belt, and buffer geometries/materials explicitly dispose on unmount.
- **Adaptive Performance**: Four graphics presets (`low`, `medium`, `high`, `ultra`) dynamically adjust DPR, star counts, galaxy density, asteroid instances, sphere tessellation, and bloom post-processing.
- **Physics Separation**: N-body gravitational integration (`src/lib/physicsEngine.ts`) runs inside `src/workers/gravityWorker.ts` using fixed-timestep sub-stepped **Velocity Verlet** integration with gravitational softening `ε` to prevent numerical singularities.
- **WebGL Fallback**: `WebGLBoundary` detects WebGL availability and catches runtime rendering errors gracefully so all data panels, calculators, encyclopedia, and chat remain accessible.

## Security Practices

- No private API keys exist in frontend source or `VITE_*` variables.
- Backend validates inputs via Pydantic, enforces per-IP rate limiting, applies explicit CORS origins, and sets HTTP timeouts on outbound API calls.
- Core exploration features require zero user registration.
