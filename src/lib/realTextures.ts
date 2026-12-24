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
 * Local 2K CC BY 4.0 textures sourced from Solar System Scope (NASA elevation & imagery).
 * Pluto uses our procedural Tombaugh Regio map since Solar System Scope does not distribute
 * a 2K New Horizons equirectangular map under CC BY 4.0.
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

export function loadCachedTexture(url: string, isColor = true): THREE.Texture {
  const existing = texCache.get(url);
  if (existing) return existing;

  const tex = loader.load(url, (loaded) => {
    loaded.anisotropy = 8;
    loaded.generateMipmaps = true;
    loaded.minFilter = THREE.LinearMipmapLinearFilter;
    loaded.magFilter = THREE.LinearFilter;
    loaded.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    loaded.needsUpdate = true;
  });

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

export function getResolvedBodyTextures(bodyId: string): {
  map: THREE.Texture;
  nightMap?: THREE.Texture;
  cloudMap?: THREE.Texture;
  ringMap?: THREE.Texture;
  bumpMap?: THREE.Texture;
  isPhotographic: boolean;
} {
  const entry = LOCAL_TEXTURE_MAP[bodyId];
  if (!entry) {
    const proc = getPlanetTextures(bodyId);
    return {
      map: proc.map,
      bumpMap: proc.bumpMap,
      cloudMap: proc.cloudMap,
      ringMap: proc.ringMap,
      isPhotographic: false,
    };
  }
  return {
    map: loadCachedTexture(entry.map, true),
    nightMap: entry.nightMap ? loadCachedTexture(entry.nightMap, true) : undefined,
    // Cloud map luminance is treated as linear coverage mask (non-color data) inside CLOUD_FRAG
    cloudMap: entry.cloudMap ? loadCachedTexture(entry.cloudMap, entry.map.includes('venus')) : undefined,
    ringMap: entry.ringMap ? loadCachedTexture(entry.ringMap, true) : getPlanetTextures(bodyId).ringMap,
    isPhotographic: true,
  };
}

export function disposeRealTextureCache(): void {
  texCache.forEach((t) => t.dispose());
  texCache.clear();
}
