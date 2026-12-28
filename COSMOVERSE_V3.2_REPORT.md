# CosmoVerse V3.2 release verification

**28 December 2026 · `release/v3.2-experience` · Feature freeze**

**Decision:** Staging deployed and browser-verified. Suitable for human PR review, not yet a production approval. No critical hosted regression remains known. Residual risks include free-tier cold starts, unavailable Gemini, occasional upstream fallback, large Cesium delivery, and device-specific rendering not covered by cloud Chromium.

## Hosted staging verification (28 December 2026)

- Frontend: [Vercel staging](https://cosmoverse-v32-staging.vercel.app), Ready on its separate Hobby project.
- Backend: [Render health](https://cosmoverse-v32-staging.onrender.com/api/health), Live on Free. Health and database checks returned 200. Correct Vercel origin CORS was verified from the response header.
- Hosted Chromium visited all 18 routes (landing + 17 modules, Earth Map included). The hosted audit log records no horizontal overflow at 1366, 390, and 360 px; route timing and JS sizes are in [audit.json](./docs/v3.2/staging/audit.json). Representative controls were exercised for planet switches, Galaxy, Black Hole, satellites, gravity, missions, events, exoplanets, stellar evolution, eclipse, surface, assistant, quiz, settings and mobile Solar System. Earth Map zoom/follow was exercised and its mobile measurement/layer panels opened.
- Hosted evidence: [landing](./docs/v3.2/staging/landing.jpg), [dashboard](./docs/v3.2/staging/dashboard.jpg), [Solar System](./docs/v3.2/staging/solar-system.jpg), [Planet Explorer](./docs/v3.2/staging/planets.jpg), [Earth Map](./docs/v3.2/staging/earth-map.jpg), [Galaxy](./docs/v3.2/staging/galaxy.jpg), [Satellite Tracker](./docs/v3.2/staging/satellites.jpg), [mobile Solar System](./docs/v3.2/staging/mobile-solar-final.jpg), [mobile Earth Map](./docs/v3.2/staging/mobile-map-final.jpg).
- Hosted API provenance: NeoWs was LIVE (7 items); APOD and satellite TLE were OFFLINE fallbacks; exoplanets were the verified offline snapshot; assistant used offline knowledge. Health reported Gemini not configured. No Gemini integration success is claimed.

### Solar System texture investigation

The initial all-route script logged 10 `ERR_CONNECTION_RESET` texture requests while the Solar System page was navigated away from after a short wait. Follow-up isolated this to the audit harness: it moved to the next route while planetary textures were still being requested, canceling those outstanding page requests. These were not 10 independently reproducible CDN resets.

All 15 deployed texture URLs were then checked individually with HTTP HEAD: every response was 200, the JPEG/PNG content type matched its file, and content lengths matched the repository assets. Vercel returned cache HIT; textures use `public, max-age=0, must-revalidate`, so a fresh browser context received quick 304 revalidations from the warm edge cache. In a fresh Chromium context held on Solar System, all 15 texture requests completed, no texture request failed, one WebGL canvas rendered, and no page/console errors occurred. After reload (warm browser cache), all 15 assets were served from browser cache (zero response-body transfer reported), canvas remained present, and no request failed. The rendered Solar System screenshot is retained. No texture quality change or app concurrency change was warranted.

### Hosted performance

The single hosted audit sample reported route TTFB of 212–703 ms and FCP of 552–1,920 ms. This is one Chromium run against a free-tier Render API and Vercel CDN, not a multi-run benchmark. The Solar System dedicated cold-context pass had navigation load 739 ms and warm reload load 276 ms; its FCP measurements were 2,020 ms and 368 ms respectively. Texture request timings and transfer sizes are captured in the browser performance entries; first context responses revalidated at the CDN, while the warm browser cache reported 300 bytes per resource and decoded body size zero. Do not interpret those revalidation timings as full image download timings or promise device FPS.

## Recovered work and fixes

The starting checkout was at `4950bbe`. Five commits after the V3.1 tip already covered chunk separation, API retries, route recovery, repository cleanup and navigation. The working tree contained the map panels, GeographicLib dependency, overlay and opacity changes, regression tests, screenshots and unfinished documentation. Those changes were retained and validated rather than reimplemented. The old browser log recorded 24 passing cases; it did not establish the current suite's result.

- **Startup:** no listeners on 4173, 5173 or 8000 caused the connection refusal. Started Vite dev, the built preview and FastAPI on loopback. The API initially answered HTTP 200 without the preview origin's CORS header. Added localhost and 127.0.0.1 on 4173 to the development defaults and examples, preserving explicit overrides. The integrated browser opened [Solar System](http://127.0.0.1:4173/solar-system), rendered one canvas, and read health and Earth JSON. See [startup commands](./README.md#prerequisites) to restart after shutdown.
- **API resilience:** shared reads, independent cancellation, visibility-aware backoff, manual/automatic reconnection and mounted view refresh. A real dashboard request exposed a 6 s upstream wait versus a 4.5 s browser deadline. NASA calls now have a 3.5 s overall budget; temporary NeoWs failures stay offline when cached. On retest APOD returned 200 OFFLINE and NeoWs 200 LIVE. Concurrent/repeated exoplanet refreshes use a single ongoing synchronization and a one-minute cooldown. Gemini calls no longer synchronously block the API event loop; no live Gemini key was used.
- **Navigation and recovery:** grouped destinations, saved favorites, recent searches, first-use prompts, keyboard/touch search and focus containment. Route import/render failures leave shell navigation usable. Explicit reload remains available if a failed module import is cached.
- **Map and mobile:** independent planet and Cesium imports, resolution limits, request-render mode, retained camera, focused coordinate searches, imagery fallback and opacity controls. WGS84 paths and smaller-region polygons support unit changes, undo and clear. SGP4 overlays use physical heights, distinguish orbit from ground track, disclose stale elements and stop following on manual camera movement.

## Final local validation

Windows, Node 24.12.0, Python 3.14 virtual environment, Chromium with software WebGL available. The release build used Vite 6.4.6.

| Check | Actual outcome |
|---|---|
| Clean npm install | 457 packages; Cesium postinstall copied runtime assets and notices |
| TypeScript / ESLint | Final `npm run typecheck` and `npm run lint` passed; ESLint passed with zero warnings allowed |
| Vitest 4.1.12 | 50/50 in 16 files; recovery cases deliberately throw and retry |
| Python compile / pytest | Final backend pytest run passed 18/18, including local CRUD, public API isolation, CORS and slow upstream fallbacks. One Starlette TestClient/httpx deprecation warning |
| Production Playwright | 33/33 before and after tooling patches; final run 8.3 min, one worker |
| Layout / mobile | 18 entries × 6 widths = 108 layout checks (360, 390, 768, 1024, 1366, 1920 px) on low graphics. Separate touch, modal focus and map interactions; pixel checks for rendered measurement and orbit lines at 390, 768 and 1366 px |
| Production builds | Final local `npm run build` passed in 16.40 s. Independent clean Vercel-style build passed with placeholder HTTPS API origin; checked emitted origin, country data and Cesium workers. Large lazy chunk warning remains |
| Hosting configuration / hosted checks | Vercel staging (Hobby) and Render staging (Free) are live; auto deployments remain off. Render health/database checks returned 200 and the Vercel CORS origin matched. The independent hosted 18-route run and isolated cold/warm texture checks are recorded above and in `docs/v3.2/staging/audit.json`. |

### Browser audit

In addition to deterministic tests that block or mock remote services, a separate Chromium pass opened all 18 entries at 1280 × 800 with the running API. No uncaught page errors, console errors, shader/context loss diagnostics or route alerts were recorded. The one aborted APOD request was fixed and retested as described above. This was representative interaction coverage, not exhaustive validation of every possible button sequence or scientific value.

| Entries | Evidence |
|---|---|
| Landing, Mission Control | Landing canvas, API reads, onboarding, favorites, palette, forced outage and recovery |
| Solar System, Planet Explorer | Mobile camera and object controls, world/lighting switches, one active canvas; decoded all 15 local textures (minimum width 2048 px) and checked body-specific mappings |
| Earth Map | Direct URL, back/forward, reload, zoom, camera centering, fallback/retry, layer sliders, distance/area, orbital paths, cleanup and return to planet |
| Galaxy, Black Hole, Gravity Sandbox | Galaxy info and fullscreen, M87 preset, presets panel, worker-backed scene and physics tests |
| Satellite Tracker | Search, telemetry, stale TLE precedence, offline fallback and HTTP 200 feed |
| Space Missions, Cosmic Events, Exoplanets | ISRO and meteor filters, cached catalog response HTTP 200 and planet canvas |
| Stellar Evolution, Eclipse, Surface | Main sequence stage, lunar eclipse and Moon surface selections |
| AI Assistant, Encyclopedia, Settings | Chat POST 200 with offline knowledge, quiz tab, graphics preset and failed route recovery |

## Measurements

Cold 1366 × 768 contexts, external requests blocked. Decimal gzip **bytes requested for JavaScript**, excluding images and static worker assets. [Baseline](./docs/v3.2/before.json) · [Recovered intermediate profile](./docs/v3.2/after.json) · [Final profile](./docs/v3.2/release.json).

| Entry | Baseline | Release | Saved |
|---|---:|---:|---:|
| Landing | 513,180 | 390,947 | 23.8% |
| Mission Control | 503,744 | 116,810 | 76.8% |
| Planet Explorer | 517,165 | 466,544 | 9.8% |
| Earth Map | 1,678,791 | 1,219,759 | 27.3% |

None of the three non-map samples requested Cesium. The map chunk went from 4,306,440 to 4,081,844 raw bytes and 1,160,200 to 1,092,847 gzip bytes. All emitted JS combined went from 1,767,361 to 1,710,315 gzip bytes. Across three map loads, median DOM canvas insertion improved from 1,376 to 745 ms, but the median offline provider label regressed from 3,967 to 6,384 ms (release range 2,575–8,036 ms). Neither measures first complete imagery. These small samples do not establish a consistent speedup.

[Runtime benchmark](./docs/v3.2/runtime.json): independent roughly five-second samples of distinct frames submitting WebGL draws. Heap is JS only. An idle request-render map should not submit continuously; its draw rate is **not** interactive FPS.

| Scene / width | First draw | Heap | Draw frames/s |
|---|---:|---:|---:|
| Landing / 1366 | 689 ms | 11 MiB | 3.19 |
| Earth Map / 1366 | 1,044 ms | 78 MiB | 1.60 |
| Satellite Tracker / 390 | 249 ms | 14 MiB | 31.88 |
| Solar System / 360 | 210 ms | 23 MiB | 16.55 |
| Galaxy / 390 | 187 ms | 13 MiB | 30.21 |

The landing and solar samples warrant hardware testing before promising smooth performance. No physical-device, Safari, Firefox or load-test claim is made.

### Screenshots

[Landing](./docs/v3.2/release-landing.jpg) · [Dashboard](./docs/v3.2/release-dashboard.jpg) · [Planets](./docs/v3.2/release-planets.jpg) · [Map](./docs/v3.2/release-map.jpg) · [Desktop measurement](./docs/v3.2/measure-1366.jpg) · [Tablet orbit](./docs/v3.2/orbit-768.jpg) · [Phone measurement](./docs/v3.2/measure-390.jpg) · [Phone follow](./docs/v3.2/orbit-390.jpg)

These phone captures intentionally use blocked remote services:

<img src="./docs/v3.2/runtime-solar.jpg" width="220" alt="Solar System mobile controls"> <img src="./docs/v3.2/runtime-satellites.jpg" width="220" alt="Satellite Tracker mobile controls"> <img src="./docs/v3.2/runtime-galaxy.jpg" width="220" alt="Galaxy mobile controls">

## Security and release gates

- Gitleaks checked the exported tracked source and Git history across local refs, with redaction. No leaks detected. This does not cover unreachable objects, unrelated forks, hosting secrets or private ignored files. No tracked runtime DB, environment credentials, caches or ignored files were found.
- Initial npm audit: 3 critical, 2 high and 3 moderate affected packages, all development-only. Patched Vite, React plugin, Vitest and jsdom. Final npm audit: zero known vulnerabilities. Python pip check passed and pip-audit reported none for installed packages. Render resolves requirements separately; audit the deployed versions. Recharts 2 and three-mesh-bvh 0.7 emitted deprecation warnings.
- All 15 distributed texture filenames appear in [attribution](./ASSET_ATTRIBUTION.md); verified GeographicLib's MIT notice and emitted Cesium license/third-party manifests. Retain map provider credits. Keyless availability does not grant unlimited production traffic; check provider quotas, terms and image-specific copyrights before public use.
- Follow [manual hosting instructions](./README.md#manual-release-vercel--render). The public configuration excludes unauthenticated demo user APIs, unlike local development. Anonymous API limits and caches are per process. Confirm proxy client-IP behavior and enforce quotas before enabling paid credentials. Render local disk is not durable. The Gemini integration uses a legacy SDK/model and was not live-tested.
- Offline means bundled fallbacks with the site loaded, not a service-worker installation. Measurements exclude terrain; do not use self-crossing polygons. Historical orbital elements are illustrative, not current telemetry. Online NASA imagery was unavailable on the final dashboard check.

## Changed files and proposed PR

**Title:** Stabilize CosmoVerse V3.2 exploration, offline recovery and public release configuration

**Summary:** Isolate Cesium and planet loading, preserve navigation during failures, finish mobile map measurements and satellite controls, patch the toolchain, and provide manual Vercel/Render configuration. No V4.0 features. This branch descends from V3.1 (`9000f70`), not directly from current main (`8adddc4`); a PR to main includes the unmerged V3.1 history. Review that combined diff before approval.

| Area | Files or groups changed relative to V3.1 |
|---|---|
| Routing and experience | `src/App.tsx`, layout shell, sidebar, palette, loading and recovery components, navigation store, DataBadge, SpaceCanvas, WebGLBoundary and CSS |
| Earth and data | `src/components/earth/`, measurements, satellite propagation, API client, backend monitor, exoplanet client, planet/details, dashboard, galaxy, exoplanet and tracker pages |
| API | Backend config, database, router registration, NASA, exoplanet and Gemini services, API and public-mode tests |
| Validation, release and docs | Package manifests, Vite/ESLint, CI, unit/browser suites, profile script, release URL check, environment examples, ignore rules, Vercel and Render configs, README, architecture, attribution, roadmap, tasks and V3.2 captures |

Exact inventory: `git diff --name-status 9000f70...HEAD`. Approval is required before either merge or deployment. Keep Universe Zoom and advanced experiences on the [V4.0 roadmap](./ROADMAP.md).
