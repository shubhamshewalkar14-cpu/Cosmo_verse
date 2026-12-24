# Asset & Data Attribution

## 3D Textures & Shaders
- **Photographic 2K Planetary Maps (`public/textures/`)**: Sourced from **Solar System Scope** (`https://www.solarsystemscope.com/textures/`), distributed under **Creative Commons Attribution 4.0 (CC BY 4.0)** and derived from NASA elevation and planetary imagery:
  - `2k_sun.jpg`, `2k_mercury.jpg`, `2k_venus_surface.jpg`, `2k_venus_atmosphere.jpg`
  - `2k_earth_daymap.jpg`, `2k_earth_nightmap.jpg`, `2k_earth_clouds.jpg`
  - `2k_mars.jpg`, `2k_jupiter.jpg`, `2k_saturn.jpg`, `2k_saturn_ring_alpha.png`
  - `2k_uranus.jpg`, `2k_neptune.jpg`, `2k_moon.jpg`, `2k_stars_milky_way.jpg`
- **Procedural Fallback & Shaders**: Pluto’s surface texture (Tombaugh Regio approximation), corona glow sprites, Earth day/night city-lights terminator shader, Saturn ring shadow shader, solar plasma shader, smooth circular GLSL star-sprite shader, and black hole accretion disk / lensing approximation shader are original procedural code in `src/lib/textures.ts` and `src/components/three/*`.
- All textures are stored locally under `public/textures/` for reliable offline exploration with zero runtime CDN failures.

## Scientific Reference Data
Physical constants, orbital parameters, planetary stats, moon counts, missions, and astronomical phenomena are curated from public scientific references:

- **NASA NSSDC Planetary Fact Sheets** (masses, diameters, gravities, temperatures, orbital/rotation periods, axial tilts, eccentricities)
- **NASA / JPL Solar System Dynamics & CNEOS** (moon counts, NEO reference data, Apophis 2029 flyby)
- **NASA History Office, JPL, ESA, STScI, JHU APL** (Apollo, Voyager, JWST, Hubble, Perseverance, Parker Solar Probe, Artemis)
- **ISRO (Indian Space Research Organisation)** (Chandrayaan-1, Mangalyaan/MOM, Chandrayaan-3, Aditya-L1)
- **Event Horizon Telescope (EHT) Collaboration / ESO** (Sagittarius A* and M87* mass/distance references)
- **CelesTrak / NORAD** (reference Two-Line Element snapshot formats for offline SGP4 propagation; live TLEs fetched via backend when online)
- **International Meteor Organization (IMO) & NASA GSFC Eclipse Reference** (annual meteor shower windows and historical eclipse references)
- **ESA Gaia / Planck Collaborations & NASA Exoplanet Archive** (Milky Way, cosmology, and exoplanet reference figures)

## Typography & Icons
- Fonts: `Space Grotesk`, `Inter`, `JetBrains Mono` (Google Fonts) with system sans/monospace fallbacks.
- Icons: `lucide-react` (ISC license).
