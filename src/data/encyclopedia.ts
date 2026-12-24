import type { EncyclopediaEntry } from '@/types/astronomy';

export const ENCYCLOPEDIA_ENTRIES: EncyclopediaEntry[] = [
  {
    id: 'solar-system-overview',
    title: 'Solar System',
    category: 'Planets',
    summary: 'Our gravitationally bound planetary system centered on the Sun, encompassing eight planets, five officially recognized dwarf planets, hundreds of moons, asteroids, and comets.',
    details: [
      'Formed roughly 4.6 billion years ago from the gravitational collapse of a dense region within a giant molecular cloud.',
      'Inner terrestrial planets (Mercury, Venus, Earth, Mars) are rocky and metallic, while outer planets (Jupiter, Saturn, Uranus, Neptune) are gas and ice giants.',
      'Beyond Neptune lies the Kuiper Belt, and far beyond that stretches the spherical Oort Cloud.',
    ],
    keyStats: [
      { label: 'Age', value: '~4.6 billion years' },
      { label: 'Major Planets', value: '8' },
      { label: 'Central Star Mass', value: '99.86% of total' },
    ],
    references: ['NASA Solar System Exploration', 'IAU Minor Planet Center'],
  },
  {
    id: 'ceres-pluto',
    title: 'Dwarf Planets (Pluto, Eris, Ceres)',
    category: 'Dwarf Planets',
    summary: 'Planetary-mass bodies that orbit the Sun and are massive enough to be rounded by self-gravity, yet have not gravitationally cleared their orbital neighborhood.',
    details: [
      'The International Astronomical Union (IAU) formally adopted the dwarf planet classification in 2006.',
      'Ceres resides in the main asteroid belt between Mars and Jupiter, while Pluto, Eris, Haumea, and Makemake orbit beyond Neptune in the Kuiper Belt and scattered disc.',
    ],
    keyStats: [
      { label: 'IAU Recognized', value: '5 (more candidates)' },
      { label: 'Largest by Radius', value: 'Pluto (1,188 km)' },
      { label: 'Innermost', value: 'Ceres (~2.77 AU)' },
    ],
    references: ['IAU Resolution B5 (2006)', 'NASA New Horizons'],
  },
  {
    id: 'europa-ocean',
    title: 'Europa (Galilean Moon)',
    category: 'Moons',
    summary: 'Jupiter’s sixth-closest moon, covered by a smooth, fractured water-ice crust suspected of hiding a global subsurface saltwater ocean.',
    details: [
      'Tidal flexing from Jupiter’s immense gravity keeps Europa’s interior warm enough to maintain liquid water below 15–25 km of ice.',
      'NASA’s Europa Clipper mission launched to investigate its habitability and ice-shell thickness.',
    ],
    keyStats: [
      { label: 'Mean Radius', value: '1,560.8 km' },
      { label: 'Orbital Period', value: '3.55 Earth days' },
      { label: 'Parent Planet', value: 'Jupiter' },
    ],
    references: ['NASA JPL Europa Mission', 'Galileo Spacecraft Archive'],
  },
  {
    id: 'main-sequence-stars',
    title: 'Main-Sequence Stars',
    category: 'Stars',
    summary: 'Stars fusing hydrogen into helium in their cores—accounting for roughly 90% of all stars in the universe, including our Sun.',
    details: [
      'Classified on the Hertzsprung–Russell diagram by spectral type (O, B, A, F, G, K, M) from hot blue giants to cool red dwarfs.',
      'A star’s mass dictates its luminosity and lifespan: massive O-type stars live only millions of years, whereas low-mass M dwarfs burn for trillions.',
    ],
    keyStats: [
      { label: 'Sun Class', value: 'G2V Yellow Dwarf' },
      { label: 'Core Reaction', value: 'p–p chain / CNO cycle' },
      { label: 'Share of Stars', value: '~90%' },
    ],
    references: ['ESA Gaia Mission', 'NASA Imagine the Universe'],
  },
  {
    id: 'milky-way-galaxy',
    title: 'Milky Way Galaxy',
    category: 'Galaxies',
    summary: 'A large barred spiral galaxy containing 100–400 billion stars, vast molecular gas clouds, dark matter halo, and our Solar System.',
    details: [
      'Spanning roughly 105,700 light-years across, its thin disk is only ~1,000 light-years thick near the Sun.',
      'The Solar System takes approximately 230 million years to complete one galactic orbit around Sagittarius A*.',
    ],
    keyStats: [
      { label: 'Diameter', value: '~105,700 light-years' },
      { label: 'Morphology', value: 'Barred Spiral (SBbc)' },
      { label: 'Sun Distance to Core', value: '~26,670 ly' },
    ],
    references: ['ESA Gaia DR3', 'NASA Astrophysics'],
  },
  {
    id: 'sagittarius-a-star',
    title: 'Sagittarius A* & Black Holes',
    category: 'Black Holes',
    summary: 'Regions of spacetime where gravitational curvature is so extreme that nothing—not even light—can escape beyond the event horizon.',
    details: [
      'Stellar-mass black holes form from massive star core collapse; supermassive black holes (millions to billions of solar masses) inhabit most large galactic centers.',
      'General relativity predicts extreme gravitational time dilation and light bending (gravitational lensing) near the photon sphere.',
    ],
    keyStats: [
      { label: 'Sgr A* Mass', value: '4.15 × 10⁶ M☉' },
      { label: 'First EHT Image', value: 'M87* (2019)' },
      { label: 'Escape Speed', value: '> c inside horizon' },
    ],
    references: ['Event Horizon Telescope Collaboration', 'Nobel Prize Physics 2020'],
  },
  {
    id: 'orion-nebula',
    title: 'Orion Nebula (M42)',
    category: 'Nebulae',
    summary: 'One of the brightest diffuse emission nebulae in the night sky and the closest massive star-forming region to Earth.',
    details: [
      'Ionized primarily by ultraviolet radiation from the hot young Trapezium star cluster embedded within its glowing gas cavity.',
      'Contains protoplanetary disks (“proplyds”) caught in the act of assembling new planetary systems.',
    ],
    keyStats: [
      { label: 'Distance', value: '~1,344 light-years' },
      { label: 'Diameter', value: '~24 light-years' },
      { label: 'Catalog', value: 'M42 / NGC 1976' },
    ],
    references: ['NASA/ESA Hubble & JWST'],
  },
  {
    id: 'asteroid-belt',
    title: 'Main Asteroid Belt',
    category: 'Asteroids',
    summary: 'A torus-shaped region between Mars and Jupiter populated by millions of rocky and metallic remnants from the early Solar System.',
    details: [
      'Despite science-fiction portrayals, asteroids are widely separated—spacecraft routinely traverse the belt without collisions.',
      'Total mass of the entire belt is estimated at only ~3–4% of Earth’s Moon, dominated by Ceres, Vesta, Pallas, and Hygiea.',
    ],
    keyStats: [
      { label: 'Location', value: '2.2 – 3.2 AU' },
      { label: 'Total Mass', value: '~3% of Moon' },
      { label: 'Largest Body', value: 'Ceres (~940 km)' },
    ],
    references: ['NASA Dawn Mission', 'JPL Small-Body Database'],
  },
  {
    id: 'comets-halley',
    title: 'Comets (Halley & Oort Cloud)',
    category: 'Comets',
    summary: 'Icy small Solar System bodies that outgas dust and plasma into glowing comas and tails when warmed near the Sun.',
    details: [
      'A comet always develops two tails pointing away from the Sun: a straight ionized gas tail pushed by solar wind, and a curved dust tail shaped by radiation pressure.',
      'Short-period comets originate largely from the Kuiper Belt; long-period comets come from the distant Oort Cloud.',
    ],
    keyStats: [
      { label: 'Halley Period', value: '~75–76 years' },
      { label: 'Composition', value: 'Water/CO₂ ice & dust' },
      { label: 'Next Halley Pass', value: '2061' },
    ],
    references: ['ESA Rosetta Mission', 'NASA Comet Fact Sheet'],
  },
  {
    id: 'trappist-1',
    title: 'Exoplanets & TRAPPIST-1 System',
    category: 'Exoplanets',
    summary: 'Planets orbiting stars beyond our Sun. Over 5,600 exoplanets have been confirmed across diverse architectures including hot Jupiters and rocky super-Earths.',
    details: [
      'Detection methods include transit photometry (Kepler, TESS), radial velocity wobble, gravitational microlensing, and direct imaging.',
      'TRAPPIST-1 hosts seven Earth-sized rocky worlds orbiting a cool ultra-cool dwarf star ~40 light-years away, with three inside the temperate habitable zone.',
    ],
    keyStats: [
      { label: 'Confirmed Worlds', value: '5,600+ (NASA Archive)' },
      { label: 'TRAPPIST-1 Distance', value: '~40.7 light-years' },
      { label: 'Key Observatories', value: 'JWST, TESS, Kepler' },
    ],
    references: ['NASA Exoplanet Archive (Caltech/IPAC)'],
  },
  {
    id: 'sgp4-satellites',
    title: 'Artificial Satellites & Orbital Regimes',
    category: 'Satellites',
    summary: 'Human-engineered spacecraft orbiting Earth across LEO, MEO, and GEO regimes for Earth observation, navigation, communications, and astrophysics.',
    details: [
      'Low Earth Orbit (LEO, ~160–2,000 km) hosts the ISS, Hubble, and Starlink constellations with ~90–100 minute periods.',
      'Medium Earth Orbit (MEO, ~20,200 km) hosts GPS navigation satellites; Geostationary Orbit (GEO, ~35,786 km) matches Earth’s rotation period.',
    ],
    keyStats: [
      { label: 'ISS Altitude', value: '~408–420 km' },
      { label: 'GPS Altitude', value: '~20,200 km' },
      { label: 'GEO Altitude', value: '~35,786 km' },
    ],
    references: ['CelesTrak / NORAD SGP4 Documentation'],
  },
  {
    id: 'big-bang-cmb',
    title: 'Cosmology, Dark Energy & CMB',
    category: 'Cosmology',
    summary: 'The study of the origin, large-scale structure, expansion, and ultimate fate of the observable universe.',
    details: [
      'Measurements of the Cosmic Microwave Background (CMB) by Planck place the age of the universe at ~13.8 billion years.',
      'In the standard ΛCDM model, ordinary baryonic matter accounts for only ~5% of cosmic energy density, dark matter ~27%, and dark energy ~68%.',
    ],
    keyStats: [
      { label: 'Age of Universe', value: '13.79 ± 0.02 Gyr' },
      { label: 'CMB Temp', value: '2.725 K' },
      { label: 'Dark Energy', value: '~68% of energy' },
    ],
    references: ['ESA Planck Collaboration', 'NASA WMAP'],
  },
  {
    id: 'james-webb',
    title: 'James Webb Space Telescope (JWST)',
    category: 'Space Missions',
    summary: 'The premier space-based infrared observatory stationed in a halo orbit around the Sun–Earth L2 Lagrange point.',
    details: [
      'Its 6.5-meter segmented gold-coated beryllium mirror provides roughly six times the light-collecting area of Hubble.',
      'A five-layer Kapton sunshield cools its science instruments below 50 K so faint infrared light from distant galaxies isn’t drowned out by heat.',
    ],
    keyStats: [
      { label: 'Mirror Diameter', value: '6.5 m (18 segments)' },
      { label: 'Station', value: 'Sun–Earth L2 (~1.5M km)' },
      { label: 'Launch Date', value: 'December 25, 2021' },
    ],
    references: ['NASA / ESA / CSA / STScI'],
  },
  {
    id: 'isro-lunar-solar',
    title: 'ISRO Deep-Space Programs',
    category: 'Space Missions',
    summary: 'India’s rapidly expanding space exploration portfolio spanning lunar water discovery, south-pole soft landing, Mars orbit, and solar physics.',
    details: [
      'Chandrayaan-1 (2008) helped confirm water/hydroxyl signatures on the Moon; Chandrayaan-3 (2023) achieved the first soft landing near the lunar south pole.',
      'Mangalyaan (2013) reached Mars orbit on its first attempt, and Aditya-L1 (2023) continuously monitors the Sun from Sun–Earth L1.',
    ],
    keyStats: [
      { label: 'Agency', value: 'ISRO (India)' },
      { label: 'Lunar South Pole', value: 'Aug 23, 2023' },
      { label: 'Solar Station', value: 'Sun–Earth L1' },
    ],
    references: ['ISRO Official Mission Archive'],
  },
];

export const ENCYCLOPEDIA_CATEGORIES = [
  'All',
  'Planets',
  'Dwarf Planets',
  'Moons',
  'Stars',
  'Galaxies',
  'Black Holes',
  'Nebulae',
  'Asteroids',
  'Comets',
  'Exoplanets',
  'Satellites',
  'Cosmology',
  'Space Missions',
] as const;
