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

## Verification Summary

- `npm run typecheck`: Passed (0 errors)
- `npm run test`: 5/5 test files, 17/17 tests passed
- `python -m compileall backend/app backend/tests`: Passed (0 errors)
- `npm run build`: Verified after Vitest config type import fix

## Key Technical Decisions

1. **React 18.3.1 + R3F 8 + Drei 9 + Three.js 0.169**: Chosen for rock-solid mutual compatibility across `@react-three/fiber`, `@react-three/drei`, and `@react-three/postprocessing` with zero peer-dependency mismatches.
2. **Offline-First Procedural PBR Textures**: High-resolution equirectangular canvas-generated textures (albedo, bump, cloud layer, planetary rings) paired with custom GLSL shaders (Fresnel atmosphere, solar plasma, black hole accretion disk & gravitational lensing ring approximation). Guarantees zero broken images, zero CORS issues, fast startup, and full offline functionality.
3. **Truthful Data Provenance**: Every data panel tags its source as `LIVE`, `CACHED`, `HISTORICAL`, `SIMULATED`, or `ESTIMATE` with source attribution and timestamps. No fabricated live metrics, future visibility claims, or fake API responses.
4. **Backend-Optional Frontend**: FastAPI backend integrates NASA APOD/NEO, CelesTrak TLEs, Gemini AI, and PostgreSQL persistence. When unreachable or missing API keys, the frontend seamlessly falls back to curated bundled datasets and a deterministic local astronomy assistant.
5. **Physics Integrity**: Gravity sandbox uses Velocity Verlet (symplectic) integration inside a Web Worker (`src/workers/gravityWorker.ts`) with gravitational softening, timestep clamping, elastic/merge collision handling, and live kinetic/potential/total energy telemetry.
6. **Graphics Scalability**: Four presets (`low`, `medium`, `high`, `ultra`) control DPR, star density, bloom post-processing, and shadow/particle counts. Includes WebGL capability detection, error boundaries, and reduced-motion accessibility support.

## Known Issues / Notes

- Windows Store `python` alias is inaccessible in sandbox; direct interpreter path is `C:\Users\Shubham\AppData\Local\Python\pythoncore-3.14-64\python.exe`.
- External live API calls (NASA, CelesTrak, Gemini) require network access and API keys configured in `backend/.env`.
- Browser subagent visual smoke test can be run after launching `npm run dev`.
