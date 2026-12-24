# CosmoVerse – AI-Powered Virtual Space Explorer

**The Universe Is Yours to Explore.**

CosmoVerse is an interactive full-stack 3D space exploration, astrophysics simulation, and astronomy education platform built with **React, TypeScript, Three.js / React Three Fiber, Tailwind CSS, Zustand, Satellite.js, Recharts, FastAPI, PostgreSQL, NASA public APIs, CelesTrak orbital elements, and Gemini AI**.

---

## Key Features (12 Working Modules + Cinematic Landing)

1. **Cinematic Landing Page** – Interactive 3D Earth & Moon hero, starfield, branding, feature previews, astronomy facts, and mission highlights.
2. **Mission Control** – NASA APOD (live via backend, honest offline fallback when disconnected), Near-Earth Objects, featured planet, space briefings, events, recent/saved objects, and guided tour.
3. **Interactive 3D Solar System** – Sun, 8 planets, Pluto, major moons, and instanced asteroid belt with Keplerian elliptical orbits, axial tilt, Saturn’s rings, Earth’s atmosphere & clouds, play/pause/reverse/speed/reset, follow-planet camera, and **Educational vs. Realistic scale**.
4. **Planet Explorer** – Rotatable 3D inspector for every body, physical telemetry, Recharts atmospheric composition, side-by-side planet comparison tool, and Earth-weight calculator.
5. **Galaxy Explorer** – Procedural 3D representations of Milky Way (with Solar System marker), Andromeda, Triangulum, Whirlpool, and Sombrero with adjustable density and rotation.
6. **Black Hole Simulator** – Dark event horizon, custom GLSL accretion disk shader with Doppler approximation, gravitational lensing halo approximation, relativistic plasma jets, live **Schwarzschild radius** (`r_s = 2GM/c²`) and **time dilation** calculators.
7. **Gravity & Orbital Mechanics Sandbox** – Symplectic **Velocity Verlet** N-body physics running in a Web Worker with 8 presets (Sun–Earth, Earth–Moon, Binary Stars, Three-Body Problem, Planetary Collision, Asteroid Flyby, Gravitational Slingshot, Mini Solar System), live kinetic/potential/total energy telemetry, collision merging, velocity/gravity vectors, and custom body spawning.
8. **Satellite Tracker** – 3D Earth with **SGP4** orbital propagation via `satellite.js` for ISS, Hubble, GPS, NOAA weather satellites, and Starlink, featuring ground tracks, orbital arcs, search/filter, tracking camera, and stale-TLE warnings.
9. **Space Mission Explorer** – Chronological timeline and interactive 3D trajectory diagrams for Apollo 11, Voyager 1 & 2, JWST, Hubble, Perseverance, Parker Solar Probe, Artemis, and **ISRO** programs (**Chandrayaan-1, Mangalyaan, Chandrayaan-3, Aditya-L1**).
10. **Cosmic Events** – Filterable calendar of annual meteor showers, historical/confirmed eclipses, conjunctions, supermoons, and JPL-tracked asteroid encounters without fabricated future predictions.
11. **Cosmo AI Space Assistant** – Context-aware Gemini assistant routed through FastAPI, with an always-available curated offline astronomy knowledge engine.
12. **Astronomy Encyclopedia & Learning Hub** – 13 searchable categories, bookmarks, interactive astronomy quiz, and unlockable exploration achievements.
13. **Settings** – Graphics quality presets (`low`, `medium`, `high`, `ultra`), star density, bloom intensity, camera sensitivity, units, scale mode, learning mode, reduced motion, and optional Web Audio sound/ambient synth.

---

## Quick Start (Frontend Only – Offline-Ready)

All 3D simulations, procedural planetary textures, physics sandbox, SGP4 satellite snapshots, encyclopedia, quizzes, and offline Cosmo AI work immediately without needing external API keys or a running backend.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

### Frontend Scripts

```bash
npm run dev        # Start Vite dev server
npm run typecheck  # Run TypeScript type check
npm run test       # Run Vitest unit & component tests
npm run build      # Type-check & build production bundle
npm run preview    # Preview production dist/
```

---

## Optional Backend Setup (FastAPI + NASA + CelesTrak + Gemini + PostgreSQL)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env to add NASA_API_KEY, GEMINI_API_KEY, and PostgreSQL DATABASE_URL
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs: `http://localhost:8000/docs`

Run backend tests:

```bash
cd backend
pytest
```

> **Note:** Private API keys (`GEMINI_API_KEY`, `NASA_API_KEY`, `SECRET_KEY`) live exclusively in `backend/.env` and are never exposed to the browser bundle. If PostgreSQL is unavailable in local dev, SQLAlchemy cleanly falls back to `sqlite:///./cosmoverse.db`.

---

## Deployment

- **Frontend**: Run `npm run build` and deploy `dist/` to Vercel, Netlify, or Cloudflare Pages. Set `VITE_API_BASE_URL` to your deployed FastAPI origin.
- **Backend**: Build and run `backend/Dockerfile` on Render, Railway, Fly.io, or Cloud Run with `DATABASE_URL`, `CORS_ORIGINS`, `NASA_API_KEY`, `GEMINI_API_KEY`, and `SECRET_KEY` configured as environment secrets.

---

## Scientific Integrity Notice

Every view clearly tags its data provenance:
- **LIVE** – Fetched from NASA or CelesTrak via the FastAPI backend.
- **CACHED** – Cached API response or bundled reference snapshot (stale TLEs are explicitly flagged).
- **HISTORICAL** – Documented scientific constants, mission archives, and confirmed astronomical references.
- **SIMULATED** – Interactive procedural visualizations, educational scale models, and physics sandbox runs.
- **ESTIMATE** – SGP4 orbital positions calculated from Two-Line Element sets.

See [ARCHITECTURE.md](./ARCHITECTURE.md) and [ASSET_ATTRIBUTION.md](./ASSET_ATTRIBUTION.md) for engineering details.
