# Asset, Imagery, Dataset & Software Licenses

Original CosmoVerse source code and procedural GLSL shaders are licensed under the **MIT License** ([LICENSE](./LICENSE)).

## 3D Planetary Textures (`public/textures/`)
- **Source**: [Solar System Scope Textures](https://www.solarsystemscope.com/textures/) (derived from NASA elevation & planetary imagery)
- **License**: **Creative Commons Attribution 4.0 International (CC BY 4.0)**
- **Stored locally** for reliable offline exploration:
  - `2k_sun.jpg`, `2k_mercury.jpg`, `2k_venus_surface.jpg`, `2k_venus_atmosphere.jpg`
  - `2k_earth_daymap.jpg`, `2k_earth_nightmap.jpg`, `2k_earth_clouds.jpg`
  - `2k_mars.jpg`, `2k_jupiter.jpg`, `2k_saturn.jpg`, `2k_saturn_ring_alpha.png`
  - `2k_uranus.jpg`, `2k_neptune.jpg`, `2k_moon.jpg`, `2k_stars_milky_way.jpg`
- **Procedural fallback**: Pluto (Tombaugh Regio approximation), Earth day/night terminator shader, sunlit cloud shader, Saturn ring shadow shader, solar plasma shader, smooth circular GLSL star-sprite shader, black hole accretion disk/lensing approximation, and deterministic exoplanet shaders are original code in `src/lib/textures.ts` and `src/components/three/*`.

## Geospatial Datasets & Map Tiles (3D Earth Map)
- **Country Boundaries (`public/data/countries.geojson`)**: [Natural Earth](https://www.naturalearthdata.com/) 110m Admin-0 Countries — **Public Domain (CC0)**.
- **Satellite Imagery (optional online layer)**: **Esri World Imagery** (`ArcGisMapServerImageryProvider`) — free keyless reference layer subject to Esri Terms of Use; always attributed inside the Earth Map HUD.
- **Street Map Tiles (optional online layer)**: **OpenStreetMap** (`© OpenStreetMap contributors`, ODbL) — subject to OSM tile usage policy.
- **Geocoding (optional online button click)**: **OpenStreetMap Nominatim** — explicit user action only, never queried on every keystroke.
- **Offline Globe Fallback**: Solar System Scope `2k_earth_daymap.jpg` (CC BY 4.0).

## Scientific Reference Datasets & Live APIs
- **NASA Exoplanet Archive TAP API (`pscomppars`)** — Caltech/IPAC (Public Domain / NASA Open Data)
- **NASA NSSDC Planetary Fact Sheets, APOD & NeoWs APIs** — Public Domain / NASA Open Data
- **NASA / JPL Solar System Dynamics & CNEOS** (moon counts, NEO references, Apophis 2029)
- **ISRO** (Chandrayaan-1, Mangalyaan/MOM, Chandrayaan-3, Aditya-L1 mission references)
- **ESA, STScI, JHU APL, EHT Collaboration, IMO, USNO** (astrophysics, mission, meteor shower, and eclipse references)
- **CelesTrak / NORAD** (GP/TLE orbital element format for SGP4 propagation via `satellite.js`)

## Core Software Dependencies
- **React**, **Vite**, **TypeScript**, **Tailwind CSS**, **Three.js**, **React Three Fiber**, **Drei**, **Framer Motion**, **Zustand**, **Recharts**, **Lucide Icons**, **FastAPI**, **SQLAlchemy**, **Pydantic** — MIT / BSD / ISC licenses.
- **CesiumJS** — **Apache License 2.0** (runtime assets copied locally at install time via `scripts/copy-cesium.mjs`, not committed to Git).
- **Satellite.js** — **MIT License**.
- **Typography**: `Space Grotesk`, `Inter`, `JetBrains Mono` (Google Fonts, OFL).

## GeographicLib geodesic (Earth Map measurements)

[geographiclib-geodesic](https://www.npmjs.com/package/geographiclib-geodesic), v2.2.0

The MIT License (MIT).

Copyright (c) 2011-2022, Charles Karney

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without
restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT.  IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.
