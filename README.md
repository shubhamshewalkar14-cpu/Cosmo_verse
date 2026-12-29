# CosmoVerse — AI-Powered Virtual Space Explorer

[V3.2 release verification and limitations](./COSMOVERSE_V3.2_REPORT.md) · [Roadmap](./ROADMAP.md)

> **The Universe Is Yours to Explore.**

An interactive, full-stack 3D space exploration, astrophysics simulation, geospatial Earth globe, and astronomy education platform built for engineering portfolios and curious learners.

![License](https://img.shields.io/badge/License-MIT-38bdf8.svg)
![React](https://img.shields.io/badge/React-18.3-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6.svg)
![Three.js](https://img.shields.io/badge/Three.js-0.169-000000.svg)
![CesiumJS](https://img.shields.io/badge/CesiumJS-1.148-6CADDF.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.11+-009688.svg)

---

## Project Objectives

- Combine **scientific integrity** (real constants, NASA APIs, symplectic physics, SGP4 orbital propagation, transparent `LIVE` / `CACHED` / `HISTORICAL` / `SIMULATED` / `ESTIMATE` provenance) with **interactive 3D graphics**.
- Operate **offline-first**: core simulations, 2K planetary textures, country boundaries, physics sandbox, and local AI knowledge engine work without mandatory cloud keys.
- Run smoothly on everyday student laptops using lazy-loaded routes, isolated Web Workers, adaptive graphics presets, and proper GPU resource disposal.

---

## Key Features (16 Modules + Landing Hero + `Ctrl+K` Command Palette)

| Module | Route | Highlights |
|---|---|---|
| **Landing Hero** | `/` | Interactive 3D Earth & Moon with 2K maps, night-side city lights, and feature overview |
| **Mission Control** | `/dashboard` | NASA APOD, NEO feed, featured world, briefings, cosmic events, recent/saved objects, guided tour |
| **Solar System Explorer** | `/solar-system` | Keplerian orbits, axial tilt, Asteroid & Kuiper Belts, Educational vs Realistic scale, date jump, **WASD Flight Mode**, camera presets |
| **Planet Explorer** | `/planets` | Unique 2K textures per body, **Daylight / Night / Realistic** modes, Earth city-lights & sunlit clouds, Saturn ring shadows, atmosphere chart, planet comparison, weight calculator |
| **Interactive 3D Earth Map** | `/planets?body=earth&mode=map` | Lazy-loaded **CesiumJS** globe, Natural Earth borders, city and coordinate search, Nominatim geocoding, Esri/OSM/offline imagery, layer opacity, WGS84 distance and area, SGP4 tracks and satellite follow mode |
| **Galaxy Explorer** | `/galaxy` | Custom GLSL circular star-sprite shaders, dust lanes, nebula knots, Milky Way (Solar System marker), Andromeda, Triangulum, Whirlpool, Sombrero |
| **Black Hole Simulator** | `/black-hole` | Turbulent fBm accretion disk, photon/Einstein ring lensing approximation, Doppler beaming, jets, temp/brightness/inclination sliders, **Schwarzschild radius** & **time dilation** calculators |
| **Satellite Tracker** | `/satellites` | **SGP4** propagation via `satellite.js` for ISS, Hubble, NOAA, GPS, Starlink with ground tracks, Day/Night/Real Earth, stale-TLE alerts |
| **Gravity Sandbox** | `/gravity-sandbox` | **Velocity Verlet** N-body physics in a Web Worker, 8 presets, custom body spawning, collision merging, energy chart, Save/Load/JSON Export |
| **Space Missions** | `/missions` | Timeline & 3D trajectories incl. Apollo 11, Voyager 1/2, JWST, Hubble, Perseverance, Parker, Artemis, and **ISRO** (**Chandrayaan-1/3, Mangalyaan, Aditya-L1**) |
| **Cosmic Events** | `/events` | Documented annual meteor showers, confirmed/historical eclipses, conjunctions, supermoons, Apophis 2029 flyby |
| **Exoplanet Explorer** | `/exoplanets` | NASA Exoplanet Archive TAP (`pscomppars`): catalog count, a searchable subset of up to 2,500 recent objects plus reference worlds, and an offline subset |
| **Stellar Evolution** | `/stellar-evolution` | Mass-driven lifecycle (`0.4–35 M☉`): nebula → protostar → main sequence → giant/supergiant → white dwarf / neutron star / black hole |
| **Eclipse Simulator** | `/eclipses` | Sun–Earth–Moon alignment with umbra cone & orbital offset slider |
| **Surface Explorer** | `/surface` | Illustrative procedural Mars & Moon horizon terrain vistas |
| **Cosmo AI Assistant** | `/assistant` | Gemini-ready FastAPI chat with context awareness & curated offline astronomy engine |
| **Encyclopedia & Hub** | `/encyclopedia` | 13 categories, bookmarks, interactive astronomy quiz, unlockable achievements |
| **Settings** | `/settings` | Graphics presets (`low`/`medium`/`high`/`ultra`), star density, bloom, sensitivity, units, reduced motion, Web Audio synth, live FPS monitor toggle |

---

## Using Earth Map

Open **Earth Map** from the sidebar or press Ctrl+K / Cmd+K and search for it. Drag to rotate, scroll or pinch to zoom, and select a marker or any point on Earth to inspect it.

- **Measure**: select two or more points for a path in km or miles. Choose **Area** for the smaller region bounded by three or more points in km² or m². Avoid crossing edges. Undo removes the last point. Closing the tool discards the drawing.
- **Layers**: adjust imagery, borders, city and landmark labels, or the grid without losing your drawing. **Reset opacity** restores the default styling.
- **Satellites**: choose a satellite, toggle the gold orbital path and cyan ground track, or follow the marker. Dragging the globe stops follow mode. Check the source and epoch: offline elements are examples, not current observations.

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite 6, Tailwind CSS 3, Framer Motion, Zustand, Recharts, Lucide Icons, React Router 7
- **3D & Geospatial**: Three.js, React Three Fiber, Drei, `@react-three/postprocessing`, custom GLSL shaders, **CesiumJS**, Natural Earth GeoJSON, `satellite.js`
- **Backend**: Python FastAPI, Pydantic v2, SQLAlchemy ORM (PostgreSQL prod / SQLite dev fallback), `httpx`, TTL + negative caching, per-IP rate limiting
- **External APIs**: NASA Exoplanet Archive TAP (`pscomppars`), NASA APOD & NeoWs, CelesTrak GP/TLE, Google Gemini API, Esri World Imagery / OpenStreetMap / Nominatim
- **Testing**: Vitest + React Testing Library, Playwright Chromium, Pytest

---

## Architecture Diagram

```text
┌────────────────────────────────────────────────────────────────┐
│   React 18 + TypeScript + Vite SPA (localhost:5173)            │
│   ├─ Lazy-loaded routes (16 modules + Landing + Ctrl+K)        │
│   ├─ Three.js / R3F + GLSL Shaders + 2K CC BY 4.0 Textures     │
│   ├─ Lazy-loaded CesiumJS 3D Earth Map (Natural Earth CC0)     │
│   ├─ Velocity Verlet N-Body Web Worker (gravityWorker.ts)      │
│   ├─ Satellite.js SGP4 Propagator                              │
│   └─ Offline-First API Client (timeouts + fallbacks)           │
└───────────────────────────┬────────────────────────────────────┘
                            │ REST / JSON (CORS-configured)
┌───────────────────────────▼────────────────────────────────────┐
│   Python FastAPI Backend (localhost:8000)                      │
│   ├─ Rate Limiter + In-Memory TTL & Negative Cache             │
│   ├─ NASA Exoplanet Archive TAP API (disk cache + sync)        │
│   ├─ NASA APOD & NeoWs Service                                 │
│   ├─ CelesTrak TLE Service                                     │
│   ├─ Gemini AI Service (offline curated fallback)              │
│   └─ SQLAlchemy ORM → PostgreSQL (SQLite local fallback)       │
└────────────────────────────────────────────────────────────────┘
```

---

## Installation & Setup

### Prerequisites
- **Node.js** 24 (as used by CI) and **npm**
- **Python** 3.11+ (optional, for the FastAPI backend)

### 1. Clone & Start Frontend (Works Standalone Offline)
```bash
git clone https://github.com/shubhamshewalkar14-cpu/Cosmo_verse.git
cd Cosmo_verse
npm ci            # Also auto-copies CesiumJS static assets via postinstall
npm run dev
```
Open `http://localhost:5173` (or the port printed by Vite).

For a production preview, run `npm run build` then `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Keep the preview terminal open for [Solar System](http://127.0.0.1:4173/solar-system) and [Earth Map](http://127.0.0.1:4173/planets?body=earth&mode=map). Starting the dev server alone does not start 4173. Playwright's own preview normally stops when the suite exits.

### 2. Optional Backend Setup (Live NASA, Exoplanets, CelesTrak & Gemini)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```
Open interactive Swagger API docs at `http://127.0.0.1:8000/docs`.

Start from the backend directory to load its local environment file. If you already override `CORS_ORIGINS`, include the exact origin you visit, such as `http://127.0.0.1:4173`, then restart Uvicorn. An HTTP 200 from the API alone does not confirm browser access.

---

## Environment & API Configuration

Copy `.env.example` (frontend) and `backend/.env.example` (backend). **Never put private API keys in `VITE_*` variables or commit `.env` files.**

| Variable | Location | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `.env` | Backend URL (defaults to `http://localhost:8000`) |
| `NASA_API_KEY` | `backend/.env` | NASA APOD & NeoWs (`DEMO_KEY` works with lower quota) |
| `GEMINI_API_KEY` | `backend/.env` | Optional live Gemini responses for Cosmo AI |
| `DATABASE_URL` | `backend/.env` | PostgreSQL URL (falls back to local SQLite if unset) |
| `CORS_ORIGINS` | `backend/.env` | Allowed frontend origins |
| `PUBLIC_DEPLOYMENT` | backend only | Set to `true` on public servers to omit the unauthenticated local demo bookmark/quiz routes. |
| `SECRET_KEY` | backend only | Reserved setting; does not enable authentication. |

## V3.2 staging demo

- **Frontend:** [cosmoverse-v32-staging.vercel.app](https://cosmoverse-v32-staging.vercel.app)
- **Backend health:** [cosmoverse-v32-staging.onrender.com/api/health](https://cosmoverse-v32-staging.onrender.com/api/health)

Hosted on a separate Vercel Hobby project and Render Free service. Render sleeps when idle and uses ephemeral storage. Automatic Git deployments remain off; Gemini is not configured.

## Google Search Console and indexing

The landing HTML includes Google ownership verification, Open Graph/Twitter metadata, and WebSite/SoftwareApplication structured data. Public route titles, descriptions, canonicals, and robots directives are updated for the active React route. [`public/robots.txt`](./public/robots.txt) allows crawling and points to [`public/sitemap.xml`](./public/sitemap.xml).

After an approved staging deployment, follow the [Search Console verification and indexing guide](./docs/SEO_GOOGLE_SEARCH_CONSOLE.md). The sitemap is a discovery hint; Google controls crawling and indexing, so submission does not guarantee rankings or immediate inclusion. If the staging hostname changes, update the absolute sitemap and static social metadata URLs while retaining the ownership meta tag.

## Manual release: Vercel + Render

These files prepare deployment, not approval. Do not create services or initiate a deployment without owner approval.

1. Choose a stable frontend HTTPS origin. On Render use [render.yaml](./render.yaml) with the approved revision. Supply `CORS_ORIGINS` as that exact origin (comma-separated for additional approved origins, no path, trailing slash or wildcard). The backend binds to `$PORT`; check `/api/health`. No private API keys are required. Leave paid integrations unset unless quotas and abuse controls are configured.
2. On Vercel use the repository root and Node 24. Set `VITE_API_BASE_URL` to the Render HTTPS origin **without** `/api` before building. [vercel.json](./vercel.json) runs a URL check and the production build, serves `dist` and rewrites single-segment SPA routes, not nested asset paths. Rebuild after changing frontend environment values.
3. Git-triggered deployments are disabled in both configurations. After an approved manual deployment, refresh `/solar-system` and `/planets?body=earth&mode=map`, check Cesium workers and textures, confirm API health in the browser and verify `/api/user/bookmarks` returns 404. Test loss and restoration of the backend. If checks fail, revert both hosts to the previous approved release.

Local SQLite and the downloaded catalog cache are ephemeral on Render. Browser progress is local. Provide a managed `DATABASE_URL` only if persistent server storage is required; CORS is not access control.

---

## Verification Commands

```bash
npm run typecheck                  # TypeScript strict check
npm run lint                       # ESLint, zero warnings allowed
npm test                           # Vitest suite
npm run build                      # Production Vite bundle
npx playwright install chromium    # Once per browser installation
npm run test:e2e                   # Tests the production preview
cd backend && python -m pytest -v  # FastAPI backend tests
```

---

## Screenshots

See [V3.2 captures](./docs/v3.2/) for the [desktop measurement tool](./docs/v3.2/measure-1366.jpg), [tablet satellite view](./docs/v3.2/orbit-768.jpg), and [phone layout](./docs/v3.2/measure-390.jpg).

## V3.2 production profile

The [baseline](./docs/v3.2/before.json) and [release profile](./docs/v3.2/release.json) use cold 1366 × 768 Chromium pages with external requests blocked. Values below sum the gzip sizes of the **requested JavaScript bundles**; they exclude images, workers served from the Cesium asset directory, and network overhead.

| Entry point | Baseline | V3.2 | Reduction |
|---|---:|---:|---:|
| Landing | 513 KB | 391 KB | 24% |
| Dashboard | 504 KB | 117 KB | 77% |
| Planet Explorer | 517 KB | 467 KB | 10% |
| Earth Map | 1,679 KB | 1,220 KB | 27% |

Earth Map no longer downloads the planet renderer and chart bundles on direct entry. The map chunk itself fell from 1,160 KB to 1,093 KB gzip (4.08 MB raw). It still triggers Vite's size warning. None of the other three sampled entry points requested Cesium.

Across three map visits, median time to insert the canvas fell from 1,376 to 745 ms, but median time to show the offline provider **rose from 3,967 to 6,384 ms**. The latter ranged from 2,575 to 8,036 ms in V3.2. These are DOM observations under software WebGL, not measurements of the first fully rendered frame or real phone performance.

Run `node scripts/profile-map.mjs local` to rebuild, serve locally on port 4192 and write a separate set of captures and metrics under `docs/v3.2/`.

---

## Known Limitations

- **Exoplanet Explorer** Phases 3–5 (`Star System`, `Galaxy Map`, `Compare`, `Discovery Lab`) are labeled `Planned`.
- **Earth Map** measures on the WGS84 ellipsoid, excluding terrain. Satellite positions are predictions, with warnings for elements more than 72 hours from the requested time.
- **Scientific approximations**: Solar System orbits use Keplerian approximations (not JPL DE440 ephemerides); black hole visuals use shader-based lensing approximations (not general relativity ray-tracing); procedural exoplanets and galaxies are artist-inspired educational models.

---

## Future Roadmap

- Complete Exoplanet Explorer Phases 3–5 (3D star systems, galactic map, Earth comparison, transit/RV/spectroscopy discovery lab).
- Evaluate 3D terrain and live weather for Earth Map, retaining the offline globe.
- Add optional user accounts & cloud-synced sandbox experiments backed by PostgreSQL.

---

## Scientific Data Sources & License

Original code is released under the **MIT License** ([LICENSE](./LICENSE)).  
Third-party texture, geospatial, dataset, and software attributions are documented in [ASSET_ATTRIBUTION.md](./ASSET_ATTRIBUTION.md).
