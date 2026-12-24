# CosmoVerse — AI-Powered Virtual Space Explorer

> **The Universe Is Yours to Explore.**

An interactive, full-stack 3D space exploration, astrophysics simulation, geospatial Earth globe, and astronomy education platform built for engineering portfolios and curious learners.

![License](https://img.shields.io/badge/License-MIT-38bdf8.svg)
![React](https://img.shields.io/badge/React-18.3-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6.svg)
![Three.js](https://img.shields.io/badge/Three.js-0.169-000000.svg)
![CesiumJS](https://img.shields.io/badge/CesiumJS-1.123-6CADDF.svg)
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
| **Interactive 3D Earth Map** | `/planets?body=earth&mode=map` | Lazy-loaded **CesiumJS** globe, Natural Earth borders, Mumbai/Pune/Solapur/Delhi/Bengaluru/Hyderabad/Chennai/Kolkata & global cities, mountains/oceans, search, `lat, lon` jump, Nominatim geocoding, graticule grid, compass, local time, Esri/OSM/offline fallback |
| **Galaxy Explorer** | `/galaxy` | Custom GLSL circular star-sprite shaders, dust lanes, nebula knots, Milky Way (Solar System marker), Andromeda, Triangulum, Whirlpool, Sombrero |
| **Black Hole Simulator** | `/black-hole` | Turbulent fBm accretion disk, photon/Einstein ring lensing approximation, Doppler beaming, jets, temp/brightness/inclination sliders, **Schwarzschild radius** & **time dilation** calculators |
| **Satellite Tracker** | `/satellites` | **SGP4** propagation via `satellite.js` for ISS, Hubble, NOAA, GPS, Starlink with ground tracks, Day/Night/Real Earth, stale-TLE alerts |
| **Gravity Sandbox** | `/gravity-sandbox` | **Velocity Verlet** N-body physics in a Web Worker, 8 presets, custom body spawning, collision merging, energy chart, Save/Load/JSON Export |
| **Space Missions** | `/missions` | Timeline & 3D trajectories incl. Apollo 11, Voyager 1/2, JWST, Hubble, Perseverance, Parker, Artemis, and **ISRO** (**Chandrayaan-1/3, Mangalyaan, Aditya-L1**) |
| **Cosmic Events** | `/events` | Documented annual meteor showers, confirmed/historical eclipses, conjunctions, supermoons, Apophis 2029 flyby |
| **Exoplanet Explorer** | `/exoplanets` | **Live NASA Exoplanet Archive TAP API (`pscomppars`, 6,488+ confirmed planets)**, search, filters, sorting, pagination, uncertainties, deterministic 3D shaders across 6 planet classes |
| **Stellar Evolution** | `/stellar-evolution` | Mass-driven lifecycle (`0.4–35 M☉`): nebula → protostar → main sequence → giant/supergiant → white dwarf / neutron star / black hole |
| **Eclipse Simulator** | `/eclipses` | Sun–Earth–Moon alignment with umbra cone & orbital offset slider |
| **Surface Explorer** | `/surface` | Illustrative procedural Mars & Moon horizon terrain vistas |
| **Cosmo AI Assistant** | `/assistant` | Gemini-ready FastAPI chat with context awareness & curated offline astronomy engine |
| **Encyclopedia & Hub** | `/encyclopedia` | 13 categories, bookmarks, interactive astronomy quiz, unlockable achievements |
| **Settings** | `/settings` | Graphics presets (`low`/`medium`/`high`/`ultra`), star density, bloom, sensitivity, units, reduced motion, Web Audio synth, live FPS monitor toggle |

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite 5, Tailwind CSS 3, Framer Motion, Zustand, Recharts, Lucide Icons, React Router 6
- **3D & Geospatial**: Three.js, React Three Fiber, Drei, `@react-three/postprocessing`, custom GLSL shaders, **CesiumJS**, Natural Earth GeoJSON, `satellite.js`
- **Backend**: Python FastAPI, Pydantic v2, SQLAlchemy ORM (PostgreSQL prod / SQLite dev fallback), `httpx`, TTL + negative caching, per-IP rate limiting
- **External APIs**: NASA Exoplanet Archive TAP (`pscomppars`), NASA APOD & NeoWs, CelesTrak GP/TLE, Google Gemini API, Esri World Imagery / OpenStreetMap / Nominatim
- **Testing**: Vitest + React Testing Library (29 tests across 8 files), Pytest (4 API tests)

---

## Architecture Diagram

```text
┌────────────────────────────────────────────────────────────────┐
│   React 18 + TypeScript + Vite SPA (localhost:5174)            │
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
- **Node.js** 18+ (tested on v24.12.0) and **npm** 9+
- **Python** 3.11+ (optional, for the FastAPI backend)

### 1. Clone & Start Frontend (Works Standalone Offline)
```bash
git clone https://github.com/shubhamshewalkar14-cpu/Cosmo_verse.git
cd Cosmo_verse
npm install       # Also auto-copies CesiumJS static assets via postinstall
npm run dev
```
Open `http://localhost:5173` (or the port printed by Vite).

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
| `SECRET_KEY` | `backend/.env` | Secret for optional JWT auth |

---

## Verification Commands

```bash
npm run typecheck                  # TypeScript strict check
npm run test                       # Vitest suite (8 files, 29 tests)
npm run build                      # Production Vite bundle
cd backend && python -m pytest -v  # FastAPI backend tests (4 tests)
```

---

## Screenshots

> Screenshot capture requires Chrome remote debugging / manual capture. To add screenshots to this public repo, save captures under `docs/screenshots/` and embed them here (recommended: Landing Hero, Solar System, Planet Explorer Earth Daylight/Night, CesiumJS Earth Map over India, Galaxy Explorer, Black Hole Simulator, Exoplanet Explorer, Gravity Sandbox).

---

## Known Limitations

- **Exoplanet Explorer** Phases 3–5 (`Star System`, `Galaxy Map`, `Compare`, `Discovery Lab`) are labeled `Planned`.
- **Earth Map** Phases 3–5 (full layer opacity manager, 3D DEM terrain, geodesic measurement tools, satellite/weather overlays) are not yet implemented.
- **Scientific approximations**: Solar System orbits use Keplerian approximations (not JPL DE440 ephemerides); black hole visuals use shader-based lensing approximations (not general relativity ray-tracing); procedural exoplanets and galaxies are artist-inspired educational models.
- **Dependency advisory**: `react-router-dom@6.28.0` reports transitive `react-router` advisories remediated by a major upgrade to v7.x (tracked for future release).

---

## Future Roadmap

- Complete Exoplanet Explorer Phases 3–5 (3D star systems, galactic map, Earth comparison, transit/RV/spectroscopy discovery lab).
- Complete CesiumJS Earth Map Phases 3–5 (layer opacity manager, 3D terrain, geodesic distance/area tools, live weather & SGP4 satellite overlay).
- Add Playwright E2E visual regression suite & upgrade `react-router-dom` to v7.
- Add optional user accounts & cloud-synced sandbox experiments backed by PostgreSQL.

---

## Scientific Data Sources & License

Original code is released under the **MIT License** ([LICENSE](./LICENSE)).  
Third-party texture, geospatial, dataset, and software attributions are documented in [ASSET_ATTRIBUTION.md](./ASSET_ATTRIBUTION.md).
