import * as THREE from 'three';

// Deterministic fast 2D hash & value noise (tileable in X for seamless equirectangular maps!)
function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function tileableNoise2D(x: number, y: number, periodX: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);

  const x0 = ((xi % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;

  const v00 = hash2(x0, yi, seed);
  const v10 = hash2(x1, yi, seed);
  const v01 = hash2(x0, yi + 1, seed);
  const v11 = hash2(x1, yi + 1, seed);

  const a = v00 + (v10 - v00) * xf;
  const b = v01 + (v11 - v01) * xf;
  return a + (b - a) * yf;
}

function fbm(u: number, v: number, baseFreqX: number, baseFreqY: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqY;
  for (let i = 0; i < octaves; i++) {
    sum += tileableNoise2D(u * fx, v * fy, fx, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}

function mixRgb(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  const c = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * c),
    Math.round(a[1] + (b[1] - a[1]) * c),
    Math.round(a[2] + (b[2] - a[2]) * c),
  ];
}

export interface PlanetTextureSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

const textureCache = new Map<string, PlanetTextureSet>();

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function makeTexture(canvas: HTMLCanvasElement, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function buildRingTexture(bodyId: string): THREE.CanvasTexture {
  const w = 512;
  const h = 32;
  const [canvas, ctx] = createCanvas(w, h);
  const img = ctx.createImageData(w, h);

  for (let x = 0; x < w; x++) {
    const r = x / (w - 1); // 0 inner, 1 outer
    let rgb: [number, number, number] = [212, 196, 160];
    let alpha = 0;

    if (bodyId === 'saturn') {
      const band1 = Math.sin(r * 95) * 0.5 + 0.5;
      const band2 = Math.sin(r * 260) * 0.5 + 0.5;
      const fine = hash2(x, 7, 101);
      // Cassini Division gap around r = 0.58 - 0.65
      const cassini = r > 0.58 && r < 0.645 ? 0.08 : 1;
      // Encke gap near outer edge
      const encke = r > 0.87 && r < 0.888 ? 0.15 : 1;
      const innerFade = Math.min(1, r / 0.08);
      const outerFade = Math.min(1, (1 - r) / 0.06);
      const cRing = r < 0.22 ? 0.32 : 1;
      alpha = Math.max(0, Math.min(0.95, (0.42 + band1 * 0.28 + band2 * 0.16 + fine * 0.12) * cassini * encke * cRing * innerFade * outerFade));

      const warm = mixRgb([162, 140, 108], [234, 218, 184], band1 * 0.65 + fine * 0.35);
      rgb = mixRgb(warm, [130, 118, 105], r < 0.22 ? 0.6 : band2 * 0.25);
    } else {
      // Uranus faint icy narrow rings
      const n1 = Math.exp(-Math.pow((r - 0.25) / 0.03, 2)) * 0.32;
      const n2 = Math.exp(-Math.pow((r - 0.52) / 0.025, 2)) * 0.4;
      const n3 = Math.exp(-Math.pow((r - 0.78) / 0.035, 2)) * 0.48;
      alpha = Math.min(0.55, n1 + n2 + n3);
      rgb = [138, 198, 214];
    }

    const aByte = Math.round(alpha * 255);
    for (let y = 0; y < h; y++) {
      const idx = (y * w + x) * 4;
      img.data[idx] = rgb[0];
      img.data[idx + 1] = rgb[1];
      img.data[idx + 2] = rgb[2];
      img.data[idx + 3] = aByte;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildEarthTextures(): PlanetTextureSet {
  const w = 512;
  const h = 256;
  const [cColor, ctxC] = createCanvas(w, h);
  const [cBump, ctxB] = createCanvas(w, h);
  const [cCloud, ctxCl] = createCanvas(w, h);

  const imgC = ctxC.createImageData(w, h);
  const imgB = ctxB.createImageData(w, h);
  const imgCl = ctxCl.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const lat = Math.abs(v - 0.5) * 2; // 0 equator, 1 pole
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;

      const cont = fbm(u, v, 5, 3, 5, 42);
      const detail = fbm(u, v, 14, 7, 3, 99);
      const elev = cont * 0.8 + detail * 0.2;

      const polarIce = lat > 0.83 + (detail - 0.5) * 0.1;
      let rgb: [number, number, number];
      let bump = 80;

      if (polarIce) {
        rgb = mixRgb([212, 224, 236], [244, 248, 252], detail);
        bump = 175;
      } else if (elev < 0.505) {
        // Ocean depth gradient
        const depth = elev / 0.505;
        rgb = mixRgb([10, 32, 76], [22, 92, 162], Math.pow(depth, 1.8));
        if (depth > 0.91) {
          rgb = mixRgb(rgb, [46, 152, 198], (depth - 0.91) / 0.09);
        }
        bump = 40;
      } else {
        const landH = (elev - 0.505) / 0.495;
        // Humid tropics vs arid mid-latitude belts vs boreal forests
        const aridMask = Math.exp(-Math.pow((lat - 0.36) / 0.16, 2)) * (0.45 + detail * 0.55);
        const lush = mixRgb([34, 92, 48], [62, 122, 58], detail);
        const desert = mixRgb([178, 150, 102], [202, 174, 122], detail);
        rgb = mixRgb(lush, desert, Math.min(0.85, aridMask));
        if (landH > 0.46) {
          rgb = mixRgb(rgb, [118, 104, 88], Math.min(1, (landH - 0.46) / 0.28));
        }
        if (landH > 0.72) {
          rgb = mixRgb(rgb, [232, 236, 242], (landH - 0.72) / 0.28);
        }
        bump = Math.min(255, Math.round(135 + landH * 120));
      }

      imgC.data[idx] = rgb[0];
      imgC.data[idx + 1] = rgb[1];
      imgC.data[idx + 2] = rgb[2];
      imgC.data[idx + 3] = 255;

      imgB.data[idx] = bump;
      imgB.data[idx + 1] = bump;
      imgB.data[idx + 2] = bump;
      imgB.data[idx + 3] = 255;

      // Swirling cloud layer
      const swirl = fbm(u + Math.sin(v * Math.PI * 3) * 0.04, v, 8, 4, 4, 307);
      const cAlpha = Math.max(0, Math.min(1, (swirl - 0.52) * 3.1));
      imgCl.data[idx] = 240;
      imgCl.data[idx + 1] = 246;
      imgCl.data[idx + 2] = 255;
      imgCl.data[idx + 3] = Math.round(cAlpha * 215);
    }
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxCl.putImageData(imgCl, 0, 0);

  return {
    map: makeTexture(cColor, true),
    bumpMap: makeTexture(cBump, false),
    cloudMap: makeTexture(cCloud, true),
  };
}

function buildGenericPlanetTextures(bodyId: string): PlanetTextureSet {
  if (bodyId === 'earth') return buildEarthTextures();

  const w = 512;
  const h = 256;
  const [cColor, ctxC] = createCanvas(w, h);
  const [cBump, ctxB] = createCanvas(w, h);
  const imgC = ctxC.createImageData(w, h);
  const imgB = ctxB.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      let rgb: [number, number, number] = [160, 160, 160];
      let bump = 128;

      if (bodyId === 'mercury' || bodyId === 'moon') {
        const n1 = fbm(u, v, 8, 4, 5, bodyId === 'mercury' ? 11 : 73);
        const craters = Math.pow(Math.max(0, 1 - Math.abs(fbm(u, v, 18, 9, 3, 211) - 0.5) * 6), 2);
        const tone = n1 * 0.78 - craters * 0.25;
        rgb = bodyId === 'mercury'
          ? mixRgb([96, 92, 88], [176, 170, 164], tone + 0.15)
          : mixRgb([108, 112, 118], [210, 214, 220], tone + 0.18);
        bump = Math.round(Math.max(0, Math.min(255, tone * 240)));
      } else if (bodyId === 'venus') {
        const warp = fbm(u, v, 6, 3, 4, 29) * 0.18;
        const bands = Math.sin((v + warp) * Math.PI * 10) * 0.5 + 0.5;
        const haze = fbm(u + warp * 0.6, v, 10, 5, 4, 57);
        rgb = mixRgb([186, 134, 72], [238, 206, 146], bands * 0.55 + haze * 0.45);
        bump = Math.round(120 + haze * 50);
      } else if (bodyId === 'mars') {
        const n = fbm(u, v, 6, 3, 5, 19);
        const fine = fbm(u, v, 16, 8, 3, 88);
        rgb = mixRgb([122, 52, 34], [212, 118, 74], n * 0.75 + fine * 0.25);
        // Dark basaltic plains
        if (n < 0.42) rgb = mixRgb(rgb, [78, 42, 32], (0.42 - n) * 2.1);
        // Polar ice caps
        if (lat > 0.87 + (fine - 0.5) * 0.08) {
          rgb = mixRgb([214, 206, 200], [244, 240, 236], fine);
        }
        bump = Math.round(Math.max(0, Math.min(255, (n * 0.7 + fine * 0.3) * 255)));
      } else if (bodyId === 'jupiter') {
        const turb = fbm(u, v, 10, 6, 4, 131) * 0.07;
        const bandCoord = (v + turb) * Math.PI * 16;
        const b1 = Math.sin(bandCoord) * 0.5 + 0.5;
        const b2 = Math.cos(bandCoord * 0.5 + 1.2) * 0.5 + 0.5;
        rgb = mixRgb([152, 108, 76], [228, 206, 174], b1 * 0.65 + b2 * 0.35);
        if (b1 < 0.28) rgb = mixRgb(rgb, [186, 120, 82], 0.55);
        // Great Red Spot
        const du = (u - 0.58) / 0.068;
        const dv = (v - 0.62) / 0.044;
        const grs = du * du + dv * dv;
        if (grs < 1.0) {
          const swirl = Math.sin(grs * 8 + Math.atan2(dv, du) * 2) * 0.15;
          rgb = mixRgb(rgb, [196, 86, 56], Math.pow(1 - grs, 0.65) * (0.85 + swirl));
        }
        bump = Math.round(115 + b1 * 40);
      } else if (bodyId === 'saturn') {
        const turb = fbm(u, v, 8, 5, 3, 177) * 0.025;
        const b = Math.sin((v + turb) * Math.PI * 18) * 0.5 + 0.5;
        const soft = Math.cos((v + turb) * Math.PI * 7) * 0.5 + 0.5;
        rgb = mixRgb([184, 158, 114], [234, 218, 176], b * 0.55 + soft * 0.45);
        if (lat > 0.78) rgb = mixRgb(rgb, [142, 138, 118], (lat - 0.78) / 0.22);
        bump = Math.round(120 + b * 24);
      } else if (bodyId === 'uranus') {
        const b = Math.sin(v * Math.PI * 6) * 0.5 + 0.5;
        const n = fbm(u, v, 6, 4, 3, 223);
        rgb = mixRgb([106, 198, 212], [166, 232, 238], b * 0.6 + n * 0.4);
        bump = Math.round(125 + n * 16);
      } else if (bodyId === 'neptune') {
        const turb = fbm(u, v, 9, 5, 3, 271) * 0.04;
        const b = Math.sin((v + turb) * Math.PI * 12) * 0.5 + 0.5;
        rgb = mixRgb([28, 68, 184], [74, 136, 236], b * 0.7 + turb * 5);
        // Subtle methane cirrus streaks
        if (b > 0.92 && fbm(u, v, 14, 7, 2, 293) > 0.58) {
          rgb = mixRgb(rgb, [186, 224, 255], 0.55);
        }
        bump = Math.round(120 + b * 26);
      } else {
        // Pluto & icy dwarf planets
        const n = fbm(u, v, 6, 3, 5, 353);
        rgb = mixRgb([134, 108, 92], [218, 206, 194], n);
        // Sputnik Planitia heart region approximation
        const hu = (u - 0.45) / 0.11;
        const hv = (v - 0.52) / 0.14;
        const heart = hu * hu + hv * hv;
        if (heart < 1.0) {
          rgb = mixRgb(rgb, [238, 230, 218], Math.pow(1 - heart, 0.7) * 0.92);
        }
        bump = Math.round(Math.max(0, Math.min(255, n * 230)));
      }

      imgC.data[idx] = rgb[0];
      imgC.data[idx + 1] = rgb[1];
      imgC.data[idx + 2] = rgb[2];
      imgC.data[idx + 3] = 255;

      imgB.data[idx] = bump;
      imgB.data[idx + 1] = bump;
      imgB.data[idx + 2] = bump;
      imgB.data[idx + 3] = 255;
    }
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  const set: PlanetTextureSet = {
    map: makeTexture(cColor, true),
    bumpMap: makeTexture(cBump, false),
  };

  if (bodyId === 'saturn' || bodyId === 'uranus') {
    set.ringMap = buildRingTexture(bodyId);
  }
  return set;
}

export function getPlanetTextures(bodyId: string): PlanetTextureSet {
  const existing = textureCache.get(bodyId);
  if (existing) return existing;
  const created = buildGenericPlanetTextures(bodyId);
  textureCache.set(bodyId, created);
  return created;
}

let glowSpriteTexture: THREE.CanvasTexture | null = null;
export function getGlowSpriteTexture(): THREE.CanvasTexture {
  if (glowSpriteTexture) return glowSpriteTexture;
  const size = 256;
  const [canvas, ctx] = createCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.22, 'rgba(255, 232, 180, 0.72)');
  grad.addColorStop(0.55, 'rgba(255, 160, 60, 0.22)');
  grad.addColorStop(1, 'rgba(255, 120, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  glowSpriteTexture = tex;
  return tex;
}

export function disposeAllProceduralTextures(): void {
  textureCache.forEach((set) => {
    set.map.dispose();
    set.bumpMap?.dispose();
    set.cloudMap?.dispose();
    set.ringMap?.dispose();
  });
  textureCache.clear();
  if (glowSpriteTexture) {
    glowSpriteTexture.dispose();
    glowSpriteTexture = null;
  }
}
