import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CelestialBody } from '@/types/astronomy';
import { getResolvedBodyTextures } from '@/lib/realTextures';
import { GRAPHICS_PRESETS, useSettingsStore } from '@/store/useSettingsStore';

export type LightingMode = 'daylight' | 'night' | 'realistic';

const MODE_INDEX: Record<LightingMode, number> = {
  realistic: 0,
  daylight: 1,
  night: 2,
};

// Physically-inspired Fresnel atmosphere glow with output colorspace & tone mapping
const ATMOSPHERE_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform vec3 uSunDir;
  uniform float uLightMode;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 3.2);
    float ndl = dot(normalize(vWorldNormal), normalize(uSunDir));
    float dayMask = smoothstep(-0.35, 0.55, ndl);

    float lightFactor;
    if (uLightMode > 1.5) {
      // Night mode: subtle sapphire limb halo
      lightFactor = 0.42;
    } else if (uLightMode > 0.5) {
      // Daylight mode: even vibrant atmospheric rim around planet
      lightFactor = 0.85;
    } else {
      // Realistic solar mode: sunlit side bright, dark limb very faint
      lightFactor = 0.14 + 0.86 * dayMask;
    }

    float glow = fresnel * uIntensity * lightFactor;
    gl_FragColor = vec4(uColor * (0.95 + fresnel * 0.45), glow);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Earth day/night shader with accurate terminator, ocean specular highlights, city lights & proper sRGB output
const EARTH_SURFACE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const EARTH_SURFACE_FRAG = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform vec3 uSunDir;
  uniform float uLightMode; // 0 = realistic, 1 = daylight, 2 = night
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndl = dot(N, L);

    // Three.js WebGL2 auto-decodes SRGBColorSpace textures to linear space
    vec3 dayCol = texture2D(uDayMap, vUv).rgb;
    vec3 nightCol = texture2D(uNightMap, vUv).rgb;

    // Gentle ocean detection mask (deep blues have higher blue than red)
    float oceanMask = smoothstep(0.02, 0.18, dayCol.b - dayCol.r);
    vec3 H = normalize(L + V);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    vec3 finalCol;

    if (uLightMode > 1.5) {
      // NIGHT MODE: Deep moonlit planet surface + vivid golden city lights
      float subtleRelief = 0.08 + 0.05 * max(dot(N, V), 0.0);
      vec3 baseDark = mix(dayCol, dayCol * vec3(0.42, 0.56, 0.85), 0.6) * subtleRelief;
      vec3 cities = nightCol * vec3(1.18, 0.92, 0.62) * 2.1;
      vec3 rim = vec3(0.18, 0.42, 0.88) * fresnel * 0.28;
      finalCol = baseDark + cities + rim;
    } else if (uLightMode > 0.5) {
      // DAYLIGHT MODE: Clear, vivid blue oceans, crisp continents, polar ice caps, gentle shading
      float wrapDiffuse = max(0.0, (ndl + 0.72) / 1.72);
      float spec = pow(max(dot(N, H), 0.0), 38.0) * oceanMask * 0.34;
      vec3 rim = vec3(0.32, 0.64, 1.0) * fresnel * 0.32;
      finalCol = dayCol * (0.48 + 0.82 * wrapDiffuse) + vec3(0.82, 0.92, 1.0) * spec + rim;
    } else {
      // REALISTIC SOLAR MODE: Crisp physically-inspired day/night terminator
      float dayFactor = smoothstep(-0.14, 0.22, ndl);
      float diffuse = max(ndl, 0.0);
      float spec = pow(max(dot(N, H), 0.0), 42.0) * oceanMask * 0.48 * dayFactor;
      vec3 rim = vec3(0.28, 0.60, 1.0) * fresnel * (0.08 + 0.92 * dayFactor) * 0.44;

      // Subtle starlight fill keeps dark continents barely discernible without flattening night contrast
      vec3 litDay = dayCol * (0.03 + diffuse * 1.32) + vec3(0.82, 0.92, 1.0) * spec + rim;
      // City lights appear ONLY on the night hemisphere and fade naturally across the terminator
      float nightMask = smoothstep(0.08, -0.22, ndl);
      vec3 litNight = dayCol * 0.028 + nightCol * vec3(1.18, 0.92, 0.62) * 1.95 * nightMask;

      // Warm golden atmospheric scattering right along the twilight terminator
      float terminator = exp(-pow(ndl * 7.2, 2.0)) * 0.14 * (1.0 - oceanMask * 0.35);
      finalCol = mix(litNight, litDay, dayFactor) + vec3(0.95, 0.50, 0.22) * terminator;
    }

    gl_FragColor = vec4(finalCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Dedicated sun-lit Cloud Shader (prevents clouds from glowing white on the dark hemisphere!)
const CLOUD_FRAG = /* glsl */ `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDir;
  uniform float uLightMode;
  uniform float uOpacity;
  varying vec3 vWorldNormal;

  varying vec2 vUv;
  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    float ndl = dot(N, L);

    vec3 tex = texture2D(uCloudMap, vUv).rgb;
    float lum = dot(tex, vec3(0.299, 0.587, 0.114));
    float alpha = smoothstep(0.08, 0.72, lum) * uOpacity;

    if (alpha < 0.01) discard;

    vec3 cloudColor;
    if (uLightMode > 1.5) {
      // Night mode: subtle dark wispy clouds so city lights remain crisp and visible
      cloudColor = vec3(0.07, 0.11, 0.18);
      alpha *= 0.28;
    } else if (uLightMode > 0.5) {
      // Daylight mode: bright crisp sunlit cloud decks
      float wrap = max(0.0, (ndl + 0.75) / 1.75);
      cloudColor = vec3(0.96, 0.98, 1.0) * (0.62 + 0.5 * wrap);
    } else {
      // Realistic mode: bright white day clouds, dim slate night clouds, warm terminator tint
      float dayMask = smoothstep(-0.18, 0.26, ndl);
      float twilight = exp(-pow(ndl * 6.5, 2.0)) * 0.22;
      cloudColor = mix(vec3(0.04, 0.06, 0.11), vec3(0.98, 0.99, 1.0) * (0.35 + 0.85 * max(ndl, 0.0)), dayMask);
      cloudColor += vec3(0.98, 0.58, 0.30) * twilight;
      alpha *= mix(0.32, 1.0, dayMask);
    }

    gl_FragColor = vec4(cloudColor, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const CLOUD_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Saturn ring shader with subtle planet shadow across the far side & proper tone mapping
const RING_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const RING_FRAG = /* glsl */ `
  uniform sampler2D uRingMap;
  uniform vec3 uPlanetCenter;
  uniform float uPlanetRadius;
  uniform vec3 uSunDir;
  uniform float uOpacity;
  uniform float uCastShadow;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vec4 tex = texture2D(uRingMap, vUv);
    float shadow = 1.0;
    if (uCastShadow > 0.5) {
      vec3 sunDir = normalize(uSunDir);
      vec3 rel = vWorldPos - uPlanetCenter;
      float alongSun = dot(rel, sunDir);
      if (alongSun < 0.0) {
        vec3 perp = rel - sunDir * alongSun;
        float d = length(perp);
        shadow = smoothstep(uPlanetRadius * 0.86, uPlanetRadius * 1.04, d) * 0.86 + 0.14;
      }
    }
    gl_FragColor = vec4(tex.rgb * shadow * 1.08, tex.a * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface PlanetMeshProps {
  body: CelestialBody;
  radius: number;
  rotationSpeed?: number;
  earthFixed?: boolean;
  /** World-space position of the Sun. If omitted or inside the planet, a safe front-right solar direction is used. */
  sunPosition?: [number, number, number];
  /** Illumination mode: 'daylight' (clear overview), 'night' (city lights), 'realistic' (Sun terminator). */
  lightingMode?: LightingMode;
  showAtmosphere?: boolean;
  showClouds?: boolean;
  paused?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
}

export function PlanetMesh({
  body,
  radius,
  rotationSpeed = 1,
  earthFixed = false,
  sunPosition,
  lightingMode = 'realistic',
  showAtmosphere = true,
  showClouds = true,
  paused = false,
  onClick,
  onDoubleClick,
}: PlanetMeshProps) {
  const surfaceRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const segments = GRAPHICS_PRESETS[graphicsQuality].sphereSegments;

  const textures = useMemo(() => getResolvedBodyTextures(body.id), [body.id]);
  const isEarth = body.id === 'earth';
  const isEarthWithShader = isEarth && Boolean(textures.nightMap);
  const hasEarthClouds = isEarth && Boolean(textures.cloudMap);
  const hasVenusClouds = body.id === 'venus' && Boolean(textures.cloudMap);
  const hasRings = Boolean(body.hasRings && (body.id === 'saturn' || body.id === 'uranus') && textures.ringMap);

  const earthMaterial = useMemo(() => {
    if (!isEarthWithShader || !textures.nightMap) return null;
    return new THREE.ShaderMaterial({
      uniforms: {
        uDayMap: { value: textures.map },
        uNightMap: { value: textures.nightMap },
        uSunDir: { value: new THREE.Vector3(0.72, 0.32, 0.62).normalize() },
        uLightMode: { value: MODE_INDEX[lightingMode] },
      },
      vertexShader: EARTH_SURFACE_VERT,
      fragmentShader: EARTH_SURFACE_FRAG,
    });
  }, [isEarthWithShader, textures.map, textures.nightMap]);

  const cloudMaterial = useMemo(() => {
    if (!hasEarthClouds || !textures.cloudMap) return null;
    return new THREE.ShaderMaterial({
      uniforms: {
        uCloudMap: { value: textures.cloudMap },
        uSunDir: { value: new THREE.Vector3(0.72, 0.32, 0.62).normalize() },
        uLightMode: { value: MODE_INDEX[lightingMode] },
        uOpacity: { value: 0.78 },
      },
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      transparent: true,
      depthWrite: false,
    });
  }, [hasEarthClouds, textures.cloudMap]);

  const atmosphereMaterial = useMemo(() => {
    if (!body.hasAtmosphere) return null;
    return new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(body.atmosphereColor || '#5caeff') },
        uIntensity: { value: body.atmosphereIntensity ?? 0.68 },
        uSunDir: { value: new THREE.Vector3(0.72, 0.32, 0.62).normalize() },
        uLightMode: { value: MODE_INDEX[lightingMode] },
      },
      vertexShader: ATMOSPHERE_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });
  }, [body.hasAtmosphere, body.atmosphereColor, body.atmosphereIntensity]);

  const ringGeometry = useMemo(() => {
    if (!body.hasRings || !body.ringInnerRatio || !body.ringOuterRatio) return null;
    const inner = radius * body.ringInnerRatio;
    const outer = radius * body.ringOuterRatio;
    const geo = new THREE.RingGeometry(inner, outer, 128);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r = Math.hypot(x, y);
      const u = (r - inner) / (outer - inner);
      uv.setXY(i, u, 0.5);
    }
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [body.hasRings, body.ringInnerRatio, body.ringOuterRatio, radius]);

  const ringMaterial = useMemo(() => {
    if (!hasRings || !textures.ringMap) return null;
    return new THREE.ShaderMaterial({
      uniforms: {
        uRingMap: { value: textures.ringMap },
        uPlanetCenter: { value: new THREE.Vector3(0, 0, 0) },
        uPlanetRadius: { value: radius },
        uSunDir: { value: new THREE.Vector3(0.72, 0.32, 0.62).normalize() },
        uOpacity: { value: body.id === 'saturn' ? 0.94 : 0.48 },
        uCastShadow: { value: lightingMode === 'daylight' ? 0.0 : 1.0 },
      },
      vertexShader: RING_VERT,
      fragmentShader: RING_FRAG,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, [hasRings, body.id, textures.ringMap, radius]);

  useEffect(() => {
    const modeIdx = MODE_INDEX[lightingMode];
    if (earthMaterial) earthMaterial.uniforms.uLightMode.value = modeIdx;
    if (cloudMaterial) cloudMaterial.uniforms.uLightMode.value = modeIdx;
    if (atmosphereMaterial) atmosphereMaterial.uniforms.uLightMode.value = modeIdx;
    if (ringMaterial) ringMaterial.uniforms.uCastShadow.value = lightingMode === 'daylight' ? 0.0 : 1.0;
  }, [lightingMode, earthMaterial, cloudMaterial, atmosphereMaterial, ringMaterial]);

  useEffect(() => {
    return () => {
      earthMaterial?.dispose();
      cloudMaterial?.dispose();
      atmosphereMaterial?.dispose();
      ringGeometry?.dispose();
      ringMaterial?.dispose();
    };
  }, [earthMaterial, cloudMaterial, atmosphereMaterial, ringGeometry, ringMaterial]);

  const worldCenterTmp = useMemo(() => new THREE.Vector3(), []);
  const sunDirTmp = useMemo(() => new THREE.Vector3(), []);
  const fallbackSunDir = useMemo(() => new THREE.Vector3(0.72, 0.32, 0.62).normalize(), []);

  useFrame((_, delta) => {
    if (surfaceRef.current) {
      surfaceRef.current.getWorldPosition(worldCenterTmp);

      // Compute safe direction TO Sun; NEVER let sun inside planet invert dot(N, L) to -1!
      if (sunPosition) {
        sunDirTmp.set(sunPosition[0], sunPosition[1], sunPosition[2]).sub(worldCenterTmp);
        if (sunDirTmp.lengthSq() > Math.max(0.25, radius * radius * 0.25)) {
          sunDirTmp.normalize();
        } else {
          sunDirTmp.copy(fallbackSunDir);
        }
      } else {
        sunDirTmp.copy(fallbackSunDir);
      }

      if (earthMaterial) earthMaterial.uniforms.uSunDir.value.copy(sunDirTmp);
      if (cloudMaterial) cloudMaterial.uniforms.uSunDir.value.copy(sunDirTmp);
      if (atmosphereMaterial) atmosphereMaterial.uniforms.uSunDir.value.copy(sunDirTmp);
      if (ringMaterial) {
        ringMaterial.uniforms.uPlanetCenter.value.copy(worldCenterTmp);
        ringMaterial.uniforms.uSunDir.value.copy(sunDirTmp);
      }
    }

    if (earthFixed || reducedMotion || paused) return;
    const dir = body.rotationPeriodHours < 0 ? -1 : 1;
    const spinBase = Math.min(0.65, 6 / Math.max(8, Math.abs(body.rotationPeriodHours)));
    if (surfaceRef.current) {
      surfaceRef.current.rotation.y += delta * spinBase * rotationSpeed * dir;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * (spinBase * 1.24) * rotationSpeed * dir;
    }
  });

  const tiltRad = earthFixed ? 0 : (body.axialTiltDeg * Math.PI) / 180;

  return (
    <group
      rotation={[0, 0, tiltRad]}
      onClick={onClick}
      onDoubleClick={(e) => {
        if (onDoubleClick) {
          e.stopPropagation();
          onDoubleClick();
        }
      }}
    >
      {/*
        CRITICAL FIX: Render Earth's custom ShaderMaterial and other planets' MeshStandardMaterial
        as SEPARATE keyed <mesh> elements. Previously, toggling `material={earthMaterial ?? undefined}`
        on the same <mesh> caused React Three Fiber to retain Earth's ShaderMaterial permanently
        after switching to Mars, Jupiter, Saturn, or any other planet.
      */}
      {isEarthWithShader && earthMaterial ? (
        <mesh key="surface-earth-shader" ref={surfaceRef} material={earthMaterial}>
          <sphereGeometry args={[radius, segments, segments]} />
        </mesh>
      ) : (
        <mesh key={`surface-std-${body.id}`} ref={surfaceRef}>
          <sphereGeometry args={[radius, segments, segments]} />
          <meshStandardMaterial
            key={`mat-std-${body.id}-${textures.isPhotographic ? 'photo' : 'proc'}`}
            map={textures.map}
            bumpMap={textures.bumpMap}
            bumpScale={body.id === 'mercury' || body.id === 'mars' || body.id === 'moon' || body.id === 'pluto' ? 0.045 : 0.015}
            roughness={textures.roughness}
            metalness={0.02}
          />
        </mesh>
      )}

      {showClouds && hasEarthClouds && cloudMaterial && (
        <mesh key="clouds-earth" ref={cloudsRef} material={cloudMaterial}>
          <sphereGeometry args={[radius * 1.016, Math.max(24, segments - 6), Math.max(24, segments - 6)]} />
        </mesh>
      )}

      {showClouds && hasVenusClouds && textures.cloudMap && (
        <mesh key="clouds-venus" ref={cloudsRef}>
          <sphereGeometry args={[radius * 1.014, Math.max(24, segments - 6), Math.max(24, segments - 6)]} />
          <meshStandardMaterial
            key="mat-clouds-venus"
            map={textures.cloudMap}
            transparent
            opacity={0.74}
            roughness={0.85}
            depthWrite={false}
          />
        </mesh>
      )}

      {showAtmosphere && atmosphereMaterial && (
        <mesh key={`atmos-${body.id}`} material={atmosphereMaterial}>
          <sphereGeometry args={[radius * 1.068, Math.max(24, segments - 6), Math.max(24, segments - 6)]} />
        </mesh>
      )}

      {hasRings && ringGeometry && ringMaterial && (
        <mesh key={`rings-${body.id}`} geometry={ringGeometry} material={ringMaterial} />
      )}
    </group>
  );
}

export const PlanetRenderer = PlanetMesh;
