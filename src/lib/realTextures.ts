import * as THREE from 'three';
import { getPlanetTextures } from '@/lib/textures';

export interface PlanetTexturePaths {
  map: string;
  nightMap?: string;
  cloudMap?: string;
  ringMap?: string;
  roughnessFallback?: number;
}

/**
 * Centralized celestial asset configuration indexed by unique planet ID.
 * Local 2K CC BY 4.0 textures sourced from Solar System Scope (NASA elevation & imagery).
 * Earth-specific maps (nightMap, cloudMap) are strictly scoped to `earth`.
 * Pluto uses its own procedural Tombaugh Regio fallback (never Earth's texture).
 */
export const LOCAL_TEXTURE_MAP: Record<string, PlanetTexturePaths> = {
  sun: { map: '/textures/2k_sun.jpg' },
  mercury: { map: '/textures/2k_mercury.jpg', roughnessFallback: 0.92 },
  venus: {
    map: '/textures/2k_venus_surface.jpg',
    cloudMap: '/textures/2k_venus_atmosphere.jpg',
    roughnessFallback: 0.82,
  },
  earth: {
    map: '/textures/2k_earth_daymap.jpg',
    nightMap: '/textures/2k_earth_nightmap.jpg',
    cloudMap: '/textures/2k_earth_clouds.jpg',
    roughnessFallback: 0.62,
  },
  mars: { map: '/textures/2k_mars.jpg', roughnessFallback: 0.9 },
  jupiter: { map: '/textures/2k_jupiter.jpg', roughnessFallback: 0.82 },
  saturn: {
    map: '/textures/2k_saturn.jpg',
    ringMap: '/textures/2k_saturn_ring_alpha.png',
    roughnessFallback: 0.82,
  },
  uranus: { map: '/textures/2k_uranus.jpg', roughnessFallback: 0.78 },
  neptune: { map: '/textures/2k_neptune.jpg', roughnessFallback: 0.78 },
  moon: { map: '/textures/2k_moon.jpg', roughnessFallback: 0.94 },
};

const loader = new THREE.TextureLoader();
const texCache = new Map<string, THREE.Texture>();
const failedUrls = new Set<string>();

export function loadCachedTexture(
  url: string,
  isColor = true,
  fallbackBodyId?: string
): THREE.Texture {
  if (failedUrls.has(url) && fallbackBodyId) {
    return getPlanetTextures(fallbackBodyId).map;
  }

  const existing = texCache.get(url);
  if (existing) return existing;

  const tex = loader.load(
    url,
    (loaded) => {
      loaded.anisotropy = 8;
      loaded.generateMipmaps = true;
      loaded.minFilter = THREE.LinearMipmapLinearFilter;
      loaded.magFilter = THREE.LinearFilter;
      loaded.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      loaded.needsUpdate = true;
    },
    undefined,
    () => {
      // Mark failed so future lookups immediately use this planet's own procedural fallback (never Earth!)
      failedUrls.add(url);
      texCache.delete(url);
    }
  );

  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texCache.set(url, tex);
  return tex;
}

export interface ResolvedBodyTextures {
  bodyId: string;
  map: THREE.Texture;
  nightMap?: THREE.Texture;
  cloudMap?: THREE.Texture;
  ringMap?: THREE.Texture;
  bumpMap?: THREE.Texture;
  isPhotographic: boolean;
  roughness: number;
}

export function getResolvedBodyTextures(bodyId: string): ResolvedBodyTextures {
  const entry = LOCAL_TEXTURE_MAP[bodyId];
  if (!entry || failedUrls.has(entry.map)) {
    const proc = getPlanetTextures(bodyId);
    return {
      bodyId,
      map: proc.map,
      bumpMap: proc.bumpMap,
      cloudMap: bodyId === 'earth' ? proc.cloudMap : undefined,
      ringMap: bodyId === 'saturn' || bodyId === 'uranus' ? proc.ringMap : undefined,
      isPhotographic: false,
      roughness: bodyId === 'mercury' || bodyId === 'mars' || bodyId === 'moon' || bodyId === 'pluto' ? 0.91 : 0.82,
    };
  }

  return {
    bodyId,
    map: loadCachedTexture(entry.map, true, bodyId),
    // Night-side city lights are STRICTLY Earth-only
    nightMap: bodyId === 'earth' && entry.nightMap ? loadCachedTexture(entry.nightMap, true, bodyId) : undefined,
    // Cloud layer is strictly scoped to Earth & Venus
    cloudMap:
      (bodyId === 'earth' || bodyId === 'venus') && entry.cloudMap
        ? loadCachedTexture(entry.cloudMap, bodyId === 'venus', bodyId)
        : undefined,
    // Ring map is strictly scoped to Saturn & Uranus
    ringMap:
      bodyId === 'saturn' || bodyId === 'uranus'
        ? entry.ringMap
          ? loadCachedTexture(entry.ringMap, true, bodyId)
          : getPlanetTextures(bodyId).ringMap
        : undefined,
    isPhotographic: true,
    roughness: entry.roughnessFallback ?? 0.84,
  };
}

export function disposeRealTextureCache(): void {
  texCache.forEach((t) => t.dispose());
  texCache.clear();
  failedUrls.clear();
}
