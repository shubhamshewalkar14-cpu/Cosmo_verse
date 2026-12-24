# CosmoVerse 3.0 – Phase Execution Plan & Audit

## Current Scope: Phase 1 ONLY (Wait for Approval Before Phase 2)

### Root Cause Audit: Dark Earth Rendering

1. **CRITICAL — Inverted Sun Vector (`uSunPos = [0,0,0]`)**:
   - `PlanetMesh` defaulted `sunPosition` to `[0, 0, 0]`.
   - `PlanetExplorerPage.tsx` and `SatelliteScene.tsx` placed Earth at world origin `[0, 0, 0]` without passing `sunPosition`.
   - Result: `L = normalize(vec3(0) - vWorldPos) = -N`, so `dot(N, L) == -1.0` across **100%** of Earth's surface — putting Earth permanently in total midnight darkness.
2. **CRITICAL — Custom `ShaderMaterial` Missing Output ColorSpace / ToneMapping**:
   - `EARTH_SURFACE_FRAG` and `ATMOSPHERE_FRAG` lacked `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`, breaking color-space consistency with `MeshStandardMaterial` and `ACESFilmicToneMapping`.
3. **Cloud Layer Shading Defect**:
   - Using `AdditiveBlending` with `2k_earth_clouds.jpg` on `MeshStandardMaterial` made night-side clouds glow artificially instead of being shadowed by the day/night terminator.
   - Fix: Dedicated GLSL cloud shader that extracts cloud alpha from luminance and shades cloud brightness by `dot(N, L)` + warm terminator scatter.
4. **No Functional Illumination Modes**:
   - Added `lightingMode: 'daylight' | 'night' | 'realistic'` support to `PlanetMesh` / `PlanetRenderer` and UI toggles in Planet Explorer (default: **`daylight`**), Satellite Tracker (default: **`daylight`**), and Hero/Solar System.
5. **Other Planets Illumination Balance**:
   - Tuned ambient + hemisphere + key directional lights in `PlanetExplorerPage.tsx`, `SatelliteScene.tsx`, `HeroScene.tsx`, and `SolarSystemScene.tsx` so rocky worlds (Mercury, Mars, Moon, Pluto), Venus clouds, Jupiter's bands, Saturn's rings + shadows, Uranus, and Neptune all display crisp, vivid detail without blowing out highlights or going pitch-black.

### Execution Phases

- [x] **Checkpoint**: Local `.git` repository initialized & pre-upgrade baseline committed
- [x] **Phase 1**: Fix dark Earth rendering, lighting modes (`Daylight`, `Night`, `Realistic`), cloud shader, atmosphere, city lights, verify all planets, typecheck, tests, build (**COMPLETED — awaiting user approval for Phase 2**)
- [ ] **Phase 2**: Redesign Planet Explorer (60–70% viewport, floating toolbar, 7 tabs, interactive 3D planetary interior cutaway)
- [ ] **Phase 3**: Centralized Camera Controller, Travel to Planet, Solar System overhaul & minimap
- [ ] **Phase 4**: Further Galaxy & Black Hole polish
- [ ] **Phase 5**: Deep audit & interactive upgrades for Surface Explorer, Exoplanets, Stellar Evolution, Eclipse, Sandbox, Missions
- [ ] **Phase 6**: Grouped navigation sidebar, responsive layout audit, independent API provider verification, performance profiling

### Note on Browser Screenshots
- Chrome remote debugging (`DevToolsActivePort`) is currently disabled in this Windows session, so automated headless/DevTools screenshots cannot be captured until the user enables `chrome://inspect/#remote-debugging`. All code, shader math, color spaces, HTTP probes, unit tests, and production builds are verified directly.
