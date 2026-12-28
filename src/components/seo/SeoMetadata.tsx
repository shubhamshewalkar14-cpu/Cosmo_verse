import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

type SeoEntry = { title: string; description: string; robots?: string };

const defaultSeo: SeoEntry = {
  title: 'CosmoVerse Virtual Space Explorer | Interactive 3D Astronomy',
  description: 'CosmoVerse by Shubham Shewalkar is a virtual space exploration platform with an interactive 3D solar system, planetary simulations, galaxies, and Earth Map.',
};

const routeSeo: Record<string, SeoEntry> = {
  '/': defaultSeo,
  '/dashboard': {
    title: 'Mission Control | CosmoVerse Virtual Space Explorer',
    description: 'Start a virtual space exploration journey with astronomy updates, featured worlds, missions, and discovery tools in CosmoVerse.',
  },
  '/solar-system': {
    title: 'Interactive 3D Solar System Explorer | CosmoVerse',
    description: 'Explore an interactive 3D solar system with planetary orbits, moons, scale modes, camera controls, and educational astronomy details.',
  },
  '/planets': {
    title: 'Planet Explorer and Earth Map | CosmoVerse',
    description: 'Explore planets with interactive 3D views, educational comparisons, and an Earth Map with layers and geospatial tools.',
  },
  '/galaxy': {
    title: 'Interactive Galaxy Explorer | CosmoVerse',
    description: 'Explore the Milky Way and nearby galaxies in an interactive astronomy simulation with star fields and galaxy details.',
  },
  '/black-hole': {
    title: 'Black Hole Simulator | CosmoVerse',
    description: 'Explore a black hole simulation with an accretion disk, gravitational lensing, and educational physics controls.',
  },
  '/satellites': {
    title: 'Satellite Tracker and Orbit Explorer | CosmoVerse',
    description: 'Explore satellite positions, orbital paths, and Earth views with clear live, cached, and offline data provenance.',
  },
  '/gravity-sandbox': {
    title: 'Gravity Sandbox and N-Body Simulation | CosmoVerse',
    description: 'Experiment with gravity and orbital motion in an interactive N-body physics sandbox with editable simulation presets.',
  },
  '/missions': {
    title: 'Space Missions Explorer | CosmoVerse',
    description: 'Explore notable space missions and planetary exploration milestones in the CosmoVerse astronomy learning platform.',
  },
  '/events': {
    title: 'Astronomy and Cosmic Events | CosmoVerse',
    description: 'Explore astronomy events including meteor showers, eclipses, conjunctions, and other notable sky events.',
  },
  '/exoplanets': {
    title: 'Exoplanet Explorer | CosmoVerse',
    description: 'Explore known exoplanets, discovery methods, and planetary properties with transparent source and offline-data labels.',
  },
  '/stellar-evolution': {
    title: 'Stellar Evolution Simulator | CosmoVerse',
    description: 'Explore how stars evolve from protostars through the main sequence to stellar remnants in an interactive simulation.',
  },
  '/eclipses': {
    title: 'Solar and Lunar Eclipse Simulator | CosmoVerse',
    description: 'Explore Sun, Earth, and Moon alignments with an interactive solar and lunar eclipse simulator.',
  },
  '/surface': {
    title: 'Planetary Surface Explorer | CosmoVerse',
    description: 'Explore illustrative Moon and Mars surface environments in an interactive virtual space exploration platform.',
  },
  '/encyclopedia': {
    title: 'Astronomy Encyclopedia and Learning Hub | CosmoVerse',
    description: 'Learn astronomy through a space encyclopedia, educational topics, bookmarks, and an interactive quiz.',
  },
  '/assistant': {
    title: 'Cosmo AI Assistant | CosmoVerse',
    description: 'Ask astronomy questions with the CosmoVerse assistant and its curated offline knowledge base.',
    robots: 'noindex,follow',
  },
  '/settings': {
    title: 'Settings | CosmoVerse Virtual Space Explorer',
    description: 'Configure local graphics, accessibility, and simulation preferences for CosmoVerse.',
    robots: 'noindex,nofollow',
  },
};

export function resolveSeoMetadata(pathname: string, search = '') {
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  const params = new URLSearchParams(search);
  const isEarthMap = normalizedPath === '/planets'
    && params.get('mode') === 'map'
    && (params.get('body') || 'earth') === 'earth';
  const entry = isEarthMap
    ? {
        title: 'Interactive Earth Map and Satellite Layers | CosmoVerse',
        description: 'Explore an interactive Earth Map with imagery layers, WGS84 distance and area tools, and illustrative satellite orbits.',
      }
    : routeSeo[normalizedPath] ?? { ...defaultSeo, robots: 'noindex,follow' };

  const canonicalPath = isEarthMap
    ? '/planets?body=earth&mode=map'
    : normalizedPath;

  return { ...entry, canonicalPath };
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.content = content;
}

export function SeoMetadata() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    const seo = resolveSeoMetadata(pathname, search);
    const canonical = new URL(seo.canonicalPath, window.location.origin).href;
    const image = new URL('/cosmoverse-social.jpg', window.location.origin).href;
    document.title = seo.title;
    setMeta('name', 'description', seo.description);
    setMeta('name', 'robots', seo.robots ?? 'index,follow');
    setMeta('property', 'og:title', seo.title);
    setMeta('property', 'og:description', seo.description);
    setMeta('property', 'og:url', canonical);
    setMeta('property', 'og:image', image);
    setMeta('property', 'og:image:alt', 'CosmoVerse interactive virtual space exploration platform');
    setMeta('name', 'twitter:title', seo.title);
    setMeta('name', 'twitter:description', seo.description);
    setMeta('name', 'twitter:image', image);

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.append(link);
    }
    link.href = canonical;
  }, [pathname, search]);

  return null;
}
