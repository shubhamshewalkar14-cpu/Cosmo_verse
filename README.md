# CosmoVerse – AI-Powered Virtual Space Explorer

**The Universe Is Yours to Explore.**

CosmoVerse is a full-stack interactive 3D space exploration, astrophysics simulation, and astronomy education platform built with **React 18, TypeScript, Vite, Tailwind CSS, Three.js / React Three Fiber, GLSL shaders, Zustand, Recharts, Satellite.js, FastAPI, SQLAlchemy, PostgreSQL/SQLite, NASA public APIs, CelesTrak orbital data, and Gemini AI**.

---

## Architecture Overview

```text
┌────────────────────────────────────────────────────────────────┐
│   React 18 + TypeScript + Vite SPA (localhost:5174)            │
│   ├─ 16 Interactive Modules + Landing Hero + Ctrl+K Palette    │
│   ├─ Three.js / R3F + Custom GLSL Shaders + Postprocessing     │
│   ├─ Local 2K CC BY 4.0 Planetary Textures (public/textures/)  │
│   ├─ Velocity Verlet N-Body Web Worker (gravityWorker.ts)      │
│   ├─ Satellite.js SGP4 Orbital Propagator                      │
│   └─ Offline-First API Client (timeout + graceful fallback)    │
└───────────────────────────┬────────────────────────────────────┘
                            │ REST / JSON (CORS-validated)
┌───────────────────────────▼────────────────────────────────────┐
│   Python FastAPI Backend (localhost:8000)                      │
│   ├─ TTL Cache + Negative Caching + Per-IP Rate Limiter        │
│   ├─ NASA Exoplanet Archive TAP API (pscomppars, 6,488+ rows)  │
│   ├─ NASA APOD & NeoWs API Integration                         │
│   ├─ CelesTrak GP/TLE Orbital Elements Integration             │
│   ├─ Gemini AI Space Assistant (with curated offline engine)   │
│   └─ SQLAlchemy ORM (PostgreSQL prod / SQLite dev fallback)    │
└────────────────────────────────────────────────────────────────┘
```

---

## All 16 Modules + Landing Page

1. **Landing Page** (`/`) – Interactive 3D Earth & Moon hero with real 2K textures, city-lights terminator, feature previews, sourced facts, and mission highlights.
2. **Mission Control** (`/dashboard`) – NASA APOD, NEO feed, featured world, space briefings, cosmic events, recent/saved objects, guided tour.
3. **Solar System Explorer** (`/solar-system`) – Keplerian orbits, axial tilt, Asteroid & Kuiper Belts, Educational vs Realistic scale, date picker, orbit opacity, **Spacecraft Flight Mode (WASD/Q/E/Shift)**, camera presets, and collapsible info panel.
4. **Planet Explorer** (`/planets`) – Real 2K textured worlds, **Daylight / Night / Realistic** illumination switcher, Earth day/night city-lights & sunlit cloud shader, Saturn ring shadows, atmosphere Recharts chart, planet comparison tool, and Earth-weight calculator.
5. **Galaxy Explorer** (`/galaxy`) – Custom GLSL circular star-sprite shaders, dust lanes, nebula knots, Milky Way (Solar System marker), Andromeda, Triangulum, Whirlpool, Sombrero, and camera presets.
6. **Black Hole Simulator** (`/black-hole`) – Turbulent fBm accretion disk shader, photon/Einstein ring lensing approximation, Doppler beaming, relativistic jets, temperature (K), brightness, inclination, **Schwarzschild radius** & **time dilation** calculators.
7. **Satellite Tracker** (`/satellites`) – SGP4 propagation via `satellite.js` for ISS, Hubble, NOAA weather, GPS, and Starlink with orbital rings, ground tracks, Day/Night/Real Earth toggle, and stale-TLE warnings.
8. **Gravity Sandbox** (`/gravity-sandbox`) – Symplectic Velocity Verlet N-body engine in a Web Worker, 8 experiment presets, custom body spawning, collision merging, energy telemetry chart, and **Save / Load / JSON Export**.
9. **Space Missions** (`/missions`) – Chronological timeline and 3D educational trajectories for Apollo 11, Voyager 1 & 2, JWST, Hubble, Perseverance, Parker Solar Probe, Artemis, and **ISRO** (**Chandrayaan-1, Mangalyaan, Chandrayaan-3, Aditya-L1**).
10. **Cosmic Events** (`/events`) – Documented annual meteor showers, historical eclipses, conjunctions, supermoons, and JPL-tracked asteroid flybys.
11. **Exoplanet Explorer** (`/exoplanets`) – **Live NASA Exoplanet Archive (`pscomppars`)** integration (`6,488+` confirmed planets, search, filters, sorting, pagination, disk cache, uncertainties, missing values marked `Not Available`) + deterministic procedural 3D **ExoplanetRenderer** across 6 planet classes.
12. **Stellar Evolution Simulator** (`/stellar-evolution`) – Mass-driven evolutionary pathway from molecular nebula through white dwarf, neutron star, or black hole.
13. **Eclipse Simulator** (`/eclipses`) – Interactive solar/lunar alignment with umbra shadow cone.
14. **Surface Explorer** (`/surface`) – Illustrative procedural Mars & Moon horizon vistas.
15. **Cosmo AI Assistant** (`/assistant`) – Gemini-ready FastAPI chat with offline curated astronomy knowledge fallback.
16. **Encyclopedia & Learning Hub** (`/encyclopedia`) – 13 searchable categories, bookmarks, interactive quiz, and achievements.
17. **Settings** (`/settings`) – Graphics presets (`low`/`medium`/`high`/`ultra`), star density, bloom, camera sensitivity, units, scale, learning mode, reduced motion, Web Audio toggle, and **optional live FPS & frame-time monitor**.

---

## Quick Start

### Frontend
```bash
npm install
npm run dev
```

### Backend (Optional for live NASA, CelesTrak, Exoplanets & Gemini APIs)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

- Swagger API Docs: `http://localhost:8000/docs`
- Environment Templates: [`.env.example`](./.env.example), [`backend/.env.example`](./backend/.env.example)

---

## Verification Commands

```bash
npm run typecheck    # TypeScript check
npm run test         # Vitest unit & component suite (6 files, 21 tests)
npm run build        # Production Vite bundle
cd backend && python -m pytest -v   # FastAPI backend suite (4 tests)
```

---

## Scientific Integrity & Attribution
- Every view labels provenance: **`LIVE`**, **`CACHED`**, **`HISTORICAL`**, **`SIMULATED`**, or **`ESTIMATE`**.
- Missing NASA Exoplanet Archive measurements remain `null` and render as **`Not Available`**.
- Procedural exoplanet and galaxy visuals are explicitly labeled as artist-inspired educational representations.
- See [ASSET_ATTRIBUTION.md](./ASSET_ATTRIBUTION.md), [ARCHITECTURE.md](./ARCHITECTURE.md), and [FINAL_AUDIT_REPORT.md](./FINAL_AUDIT_REPORT.md).
