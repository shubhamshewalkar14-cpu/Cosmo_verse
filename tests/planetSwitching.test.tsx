import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';

vi.mock('@/lib/textures', () => {
  const mk = (id: string) => {
    const tex = new THREE.Texture();
    tex.name = `proc-${id}`;
    return tex;
  };
  return {
    getPlanetTextures: (id: string) => ({
      map: mk(id),
      bumpMap: mk(`${id}-bump`),
      cloudMap: id === 'earth' ? mk('earth-cloud') : undefined,
      ringMap: id === 'saturn' || id === 'uranus' ? mk(`${id}-ring`) : undefined,
    }),
    getGlowSpriteTexture: () => new THREE.Texture(),
    disposeAllProceduralTextures: () => undefined,
  };
});

import { LOCAL_TEXTURE_MAP, getResolvedBodyTextures } from '@/lib/realTextures';
import { SOLAR_SYSTEM_DATA } from '@/data/planets';

describe('Planet Texture Isolation & Switching Regression Tests', () => {
  it('maps every photographic celestial body to its own distinct surface texture URL', () => {
    const urls = Object.entries(LOCAL_TEXTURE_MAP).map(([id, cfg]) => [id, cfg.map] as const);
    const uniqueUrls = new Set(urls.map(([, url]) => url));
    expect(uniqueUrls.size).toBe(urls.length);
  });

  it('restricts night-side city lights strictly to Earth', () => {
    for (const [id, cfg] of Object.entries(LOCAL_TEXTURE_MAP)) {
      if (id === 'earth') {
        expect(cfg.nightMap).toBe('/textures/2k_earth_nightmap.jpg');
      } else {
        expect(cfg.nightMap).toBeUndefined();
      }
    }
  });

  it('restricts clouds strictly to Earth and Venus, and rings strictly to Saturn and Uranus', () => {
    for (const body of SOLAR_SYSTEM_DATA) {
      if (body.id === 'earth') {
        expect(LOCAL_TEXTURE_MAP.earth.cloudMap).toBe('/textures/2k_earth_clouds.jpg');
      } else if (body.id === 'venus') {
        expect(LOCAL_TEXTURE_MAP.venus.cloudMap).toBe('/textures/2k_venus_atmosphere.jpg');
      } else {
        expect(LOCAL_TEXTURE_MAP[body.id]?.cloudMap).toBeUndefined();
      }

      if (body.id === 'saturn' || body.id === 'uranus') {
        expect(body.hasRings).toBe(true);
      } else {
        expect(Boolean(body.hasRings)).toBe(false);
        expect(LOCAL_TEXTURE_MAP[body.id]?.ringMap).toBeUndefined();
      }
    }
  });

  it('never leaks Earth nightMap, cloudMap, or surface texture across the full switching sequence', () => {
    const sequence = ['earth', 'mars', 'jupiter', 'saturn', 'neptune', 'mercury', 'venus', 'uranus', 'pluto', 'sun', 'earth'];
    const earthTex = getResolvedBodyTextures('earth');
    expect(earthTex.nightMap).toBeDefined();
    expect(earthTex.cloudMap).toBeDefined();

    for (const id of sequence) {
      const tex = getResolvedBodyTextures(id);
      expect(tex.bodyId).toBe(id);
      if (id !== 'earth') {
        expect(tex.nightMap).toBeUndefined();
        expect(tex.map).not.toBe(earthTex.map);
      }
      if (id !== 'earth' && id !== 'venus') {
        expect(tex.cloudMap).toBeUndefined();
      }
      if (id !== 'saturn' && id !== 'uranus') {
        expect(tex.ringMap).toBeUndefined();
      }
    }
  });
});
