# CosmoVerse 2.0 – Audit & Upgrade Plan

## Phase 1: Project Audit Summary

- **Frontend Stack**: React 18.3.1, TypeScript, Vite 5.4, Tailwind CSS 3.4, Three.js 0.169, React Three Fiber 8, Drei 9, Postprocessing, Zustand 5, Recharts, Satellite.js.
- **Audit Findings**:
  1. **Planetary Visuals**: `PlanetMesh` currently uses 512×256 procedural fBm canvas textures without Earth night-side city lights, ocean specular/roughness reflections, real photographic craters/continents, or ring shadow approximation. Upgrading to locally stored **Solar System Scope CC BY 4.0 / NASA-derived 2K equirectangular textures** + custom PBR shaders will dramatically improve realism.
  2. **Galaxy Explorer**: Currently uses plain `<pointsMaterial>` square particles with uniform size and no smooth radial falloff shader or camera preset transitions. Upgrading to a **custom GLSL circular star-sprite shader** with temperature color variation, soft glow falloff, dust lanes, distinct spiral/bulge morphology, and camera presets (`Cinematic 3/4`, `Top-Down`, `Edge-On`, `Zoom to Core`).
  3. **Black Hole Simulator**: Upgrading accretion disk shader with richer turbulent filaments, crisp photon ring, Doppler beaming, background star distortion field, adjustable **disk temperature (Kelvin)**, **brightness**, **camera inclination**, and mass scaling.
  4. **Solar System Explorer**: Adding **double-click focus**, smooth camera fly-to animations, **camera presets** (`Perspective`, `Top-Down`, `Cinematic`), **Kuiper Belt** visualization, **planet thumbnail badges**, **date/time picker**, **distance measurement** between selected planet & Sun/Earth, **orbit opacity slider**, **guided tour**, and **Spacecraft Flight Mode (WASD)**.
  5. **OFFLINE DATASET Status**: Caused because the FastAPI backend (`uvicorn` on port `8000`) was not running. Fix: fix `backend/tests/test_api.py` lifespan context, verify pytest 4/4 passes, launch `uvicorn` on port `8000`, add backend retry/refresh in `apiClient.ts` and `AppShell.tsx`.
  6. **Gravity Sandbox**: Add **save/load experiments** (localStorage), **JSON simulation export**, editable selected body mass/radius/velocity, and clean SI-units explanation badge.
  7. **UI/UX & Command Palette**: Add global **`Ctrl+K` / `Cmd+K` Command Palette** for instant navigation & object search, optional **FPS & frame-time monitor**, and keyboard shortcuts (`Space` play/pause, `R` reset camera).
  8. **New Advanced Exploration Modules** (preserving all 12 existing routes):
     - **Exoplanet Explorer** (`/exoplanets`) – verified NASA Exoplanet Archive reference systems (TRAPPIST-1, Kepler-186f, Proxima Centauri b, 51 Pegasi b, TOI-700 d) with 3D habitable zone visualization.
     - **Stellar Evolution Simulator** (`/stellar-evolution`) – interactive mass slider driving nebula → protostar → main sequence → red giant / supergiant → white dwarf / supernova / neutron star / black hole.
     - **Eclipse Simulator** (`/eclipses`) – Sun–Earth–Moon alignment with umbra/penumbra cones and solar/lunar eclipse timeline.
     - **Planet Surface Explorer** (`/surface`) – educational Mars & Moon terrain preview with first-person / orbital camera toggle and return-to-orbit control.
     - **Spacecraft Flight Mode** – integrated WASD free-flight toggle inside Solar System Explorer with autopilot to selected body and velocity/distance HUD.
  9. **Browser Screenshot Note**: Chrome remote debugging (`DevToolsActivePort`) is currently disabled in this host environment, so automated visual screenshots require enabling `chrome://inspect/#remote-debugging` by the user. All automated Vitest, pytest, TypeScript, and Vite build checks will be verified.

## Upgrade Checklist

- [x] Phase 1: Project audit & `UPGRADE_PLAN.md`
- [x] Phase 2: Download CC BY 4.0 2K textures locally & build `PlanetRenderer` (Earth clouds + night lights + ocean specular + Fresnel atmosphere, Saturn ring shadows)
- [x] Phase 3: Solar System overhaul (fly-to camera, presets, Kuiper Belt, date/time, distance measure, Spacecraft Flight WASD)
- [x] Phase 4: Galaxy Explorer GLSL smooth circular star shaders, dust lanes, presets, auto-framing
- [x] Phase 5: Black Hole Simulator upgrade (photon ring, Einstein ring, temperature, inclination, Doppler beaming)
- [x] Phase 6: Global Command Palette (`Ctrl+K`), collapsible info panels, responsive overflow polish
- [x] Phase 7: New modules (Exoplanet Explorer, Stellar Evolution, Eclipse Simulator, Planet Surface Mode)
- [x] Phase 8: Gravity Sandbox save/load/JSON export
- [x] Phase 9: Backend launched on port `8000`, `pytest` 4/4 passed, CORS updated for port `5174`
- [x] Phase 10: Optional live FPS & frame-time monitor + shader/geometry disposal audit
- [x] Phase 11: Final `tsc`, `vitest`, `pytest`, `vite build`, and live server health checks
