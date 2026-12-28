# CosmoVerse – Development Tasks & Decisions

## Phase Tracking

- [x] Workspace inspection & runtime verification (Node v24.12.0, npm 11.6.2, Python 3.14.11)
- [x] Phase 1: Project architecture, dependency setup, design system
- [x] Phase 2: Landing page, navigation shell, settings & progress stores
- [x] Phase 3: Interactive 3D Solar System & camera controls
- [x] Phase 4: Detailed Planet Explorer, comparison tool & Earth-weight calculator
- [x] Phase 5: Gravity & Orbital Mechanics Sandbox (Velocity Verlet + Web Worker)
- [x] Phase 6: Galaxy Explorer & Black Hole Simulator
- [x] Phase 7: Satellite Tracker (SGP4 / satellite.js) & Space Mission Explorer
- [x] Phase 8: FastAPI backend, PostgreSQL models, NASA/CelesTrak/Gemini integrations
- [x] Phase 9: Mission Control, Cosmic Events, Cosmo AI Assistant, Encyclopedia, Quizzes & Achievements
- [x] Phase 10: Performance optimization, automated tests, documentation, production build verification

## V3.2 release freeze — 2026-12-28

- [x] Recover previous work, restore dev/preview/API listeners and verify direct routing and CORS.
- [x] Separate the globe bundle, cap render resolution, render on demand and profile cold entries.
- [x] Check grouped navigation, onboarding, favorites, command focus, route recovery and reconnection.
- [x] Verify WGS84 paths and polygons, layer opacity, satellite overlays, mobile controls and texture isolation.
- [x] Validate 18 entries at six viewport sizes. Strict TS, ESLint, 50 frontend tests, 17 backend tests, 33 browser tests and the production build passed.
- [x] Review credentials, ignored runtime artifacts, dependencies, attribution and manual hosting configuration.
- [ ] Obtain owner approval for merge and deployment; verify actual HTTPS origins, deep links and API recovery on the hosts after approved deployment.
- [ ] Follow up on physical phone GPU/touch performance and offline imagery latency. No V4.0 features in this release.

See the [release report](./COSMOVERSE_V3.2_REPORT.md) for evidence, caveats and the proposed PR summary.

## Key Technical Decisions

1. **React 18.3.1 + R3F 8 + Drei 9 + Three.js 0.169**: Chosen for rock-solid mutual compatibility across `@react-three/fiber`, `@react-three/drei`, and `@react-three/postprocessing` with zero peer-dependency mismatches.
2. **Offline-first assets**: Locally served photographic textures, procedural surfaces and custom GLSL shaders keep the core simulations independent of remote imagery. The app still requires a static server; it does not guarantee a cold start without network access.
3. **Truthful Data Provenance**: Every data panel tags its source as `LIVE`, `CACHED`, `HISTORICAL`, `SIMULATED`, or `ESTIMATE` with source attribution and timestamps. No fabricated live metrics, future visibility claims, or fake API responses.
4. **Backend-Optional Frontend**: FastAPI backend integrates NASA APOD/NEO, CelesTrak TLEs, Gemini AI, and PostgreSQL persistence. When unreachable or missing API keys, the frontend seamlessly falls back to curated bundled datasets and a deterministic local astronomy assistant.
5. **Physics Integrity**: Gravity sandbox uses Velocity Verlet (symplectic) integration inside a Web Worker (`src/workers/gravityWorker.ts`) with gravitational softening, timestep clamping, elastic/merge collision handling, and live kinetic/potential/total energy telemetry.
6. **Graphics Scalability**: Four presets (`low`, `medium`, `high`, `ultra`) control DPR, star density, bloom post-processing, and shadow/particle counts. Includes WebGL capability detection, error boundaries, and reduced-motion accessibility support.

## Known Issues / Notes

- Live calls require connectivity. CelesTrak needs no user key, NASA can use a quota-limited demo key, and Gemini requires a server-side credential.
- See [README](./README.md) for the separate dev, preview and API commands.
