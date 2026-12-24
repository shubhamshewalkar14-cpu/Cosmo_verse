# CosmoVerse V3.1 - Stability, Accuracy and Performance

## Delivery

Implemented on `release/v3.1-stability`, preserving the existing application modules and Git history. V3.1 does not include the planned V4 experiences.

## Original issues and root causes

- TLE ingestion treated fetch time as orbital epoch; the propagator and Earth mesh also used inconsistent Earth-fixed/inertial frames.
- Responsive layouts hid or crowded simulation and map controls on smaller screens.
- Cesium continuously rendered while idle; imagery lifecycle and fallback attribution were not reliably tied to the active provider.
- Planet/map mode was partly local state instead of URL state, so browser history and direct links could diverge.
- The root TypeScript build did not validate all intended referenced projects; no browser route matrix or CI covered these regressions.
- Cached, offline, historical and failed external data were not always distinguished, and request diagnostics could include query credentials.

## Implemented fixes

- Parse the UTC epoch directly from fixed-width TLE fields (including fractional day and the 1957-2056 pivot), retain `downloadedAt` separately, and compute age from the orbital epoch. Add validation, partial/concurrent fetch handling and stale-data warnings. Correct the satellite Earth-fixed display and remove hot-loop allocations.
- Make compact navigation and explorer controls accessible on mobile, with expandable simulation panels, touch flight controls and responsive map tools. Keep existing desktop controls and modules.
- Enable Cesium request-render mode, request frames for active camera/data/imagery changes, and manage imagery listeners/providers as a single lifecycle. Handle failed providers and show active source attribution or offline fallback accurately.
- Derive Earth/planet viewing mode from query parameters, retain same-tab map camera/selection state, and cover direct URLs, refresh and Back/Forward behavior.
- Validate referenced TypeScript projects strictly; add ESLint, focused regression tests, Playwright route/interaction coverage and GitHub Actions for frontend, backend and production checks.
- Distinguish OFFLINE, CACHED, historical and live provenance. Avoid logging HTTP request URLs in backend diagnostics, bound map geocoding requests and preserve Cesium third-party notices in generated assets.
- Upgrade React Router to 7.18.8; production dependency audit reports zero vulnerabilities.

## Performance measurements

The same local benchmark harness was run before and after (baseline commit `8adddc4`, production build, Chromium headless/SwiftShader, five-second observation). Raw data and representative screenshots are in [`docs/v3.1`](./docs/v3.1/). Host load and network/cache conditions vary, so these browser timing/FPS samples are diagnostic, not physical-device performance claims.

| Metric | Before | After | Result |
| --- | ---: | ---: | --- |
| Total emitted JS, raw | 6,319,044 B | 6,344,175 B | +25,131 B (+0.4%) |
| Total emitted JS, gzip sum | 1,757,891 B | 1,767,339 B | +9,448 B (+0.5%) |
| Deferred Earth Map JS, raw | 4,303,447 B | 4,306,309 B | +2,862 B (+0.1%) |
| Deferred Earth Map JS, gzip | 1,159,054 B | 1,160,191 B | +1,137 B (+0.1%) |
| Idle map draw submissions / 5 s | 12 | 0 | No idle frame submissions observed after on-demand rendering |
| Chromium heap on map | 89 MiB | 102 MiB | Higher after run; no heap reduction claim |
| Map external imagery requests / 5 s | 2 | 1 | One fewer observed ArcGIS request |
| Map FCP | 160 ms | 96 ms | Host/cache sample only |
| Satellite view FPS sample | 12.55 | 41.47 | Host-load-sensitive sample |
| Solar System FPS sample | 9.78 | 18.23 | Host-load-sensitive sample |
| Galaxy view FPS sample | 14.66 | 33.69 | Host-load-sensitive sample |

The production build succeeds. Vite retains its expected warning that the deferred Cesium chunk is about 4.29 MB raw (1.16 MB gzip). GPU memory is not reliably available via browser APIs; the reported heap is Chromium-reported JS heap. API request counts shown in [`after.json`](./docs/v3.1/after.json) are observed host-specific requests, not an API throughput benchmark.

## Validation results

- Frontend unit tests: **39 passed**, 11 files. The original 29 passing tests remain; 10 tests were added.
- Playwright: **24 passed**. Covers key interactions/failure behavior and 18 critical routes at 360, 390, 768, 1024, 1366 and 1920 CSS-pixel widths.
- Backend: **13 passed**, with one upstream Starlette/httpx deprecation warning.
- TypeScript: `npm run typecheck` passed (`tsc -b --force` across referenced projects).
- Lint: `npm run lint` passed with zero warnings.
- Production: `npm run build` passed; only the documented large Cesium chunk warning remains.
- Dependency audit: `npm audit --omit=dev` found **0 vulnerabilities**.
- Credential scan: Gitleaks 8.30.1 previously scanned all 14 commits then reachable with no findings. The remaining V3.1 changes include no credential additions; `.env` is local/ignored and is not part of the branch.

## Screenshots

Representative before/after captures are paired for landing, Earth Map, satellite tracking, Solar System and galaxy views. After captures use desktop (1366px) for landing/map and mobile (360-390px) for the other three; all six viewport widths are exercised in the E2E route matrix.

## Remaining limitations

- Cesium remains a large deferred module; further splitting risks disrupting Cesium worker/asset loading and is deferred for measured follow-up.
- Headless SwiftShader does not represent a physical mobile GPU. Real-device FPS, frame time, thermal behavior and context-loss recovery remain to be measured.
- Chromium heap metrics are not GPU-memory metrics, and network/request counts can change with external providers and cache state.
- Nominatim/OSM remain third-party services subject to their usage policies; no paid service or terrain data was introduced.
- Browser screenshot coverage stores representative pairs instead of a redundant 18-route by six-width image grid.

## Files and artifacts

- Source, tests, config and CI changes are included in the branch commits.
- Before/after benchmark JSON and paired screenshots: [`docs/v3.1`](./docs/v3.1/).
- Planned V3.2 and V4 scope remains in [`ROADMAP.md`](./ROADMAP.md); V4 work was not started.
