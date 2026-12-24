import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CelestialBody } from '@/types/astronomy';
import { getResolvedBodyTextures } from '@/lib/realTextures';
import { GRAPHICS_PRESETS, useSettingsStore } from '@/store/useSettingsStore';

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
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 3.4);
    float daySide = smoothstep(-0.35, 0.55, dot(vWorldNormal, normalize(uSunDir)));
    float glow = fresnel * uIntensity * (0.28 + 0.72 * daySide);
    gl_FragColor = vec4(uColor, glow);
  }
`;

// Earth day/night city-lights terminator shader (blends real 2K day & night maps dynamically based on sun direction!)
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
  uniform vec3 uSunPos;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunPos - vWorldPos);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndl = dot(N, L);

    vec3 dayCol = texture2D(uDayMap, vUv).rgb;
    vec3 nightCol = texture2D(uNightMap, vUv).rgb;

    // Smooth day/night terminator
    float dayFactor = smoothstep(-0.16, 0.24, ndl);
    float diffuse = max(ndl, 0.0);

    // Subtle ocean specular reflection (oceans are darker blue than continents)
    float oceanMask = clamp((dayCol.b - dayCol.r) * 3.2, 0.0, 1.0);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 34.0) * oceanMask * 0.42 * dayFactor;

    // Thin bluish atmospheric scatter near the limb on the lit side
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 rimCol = vec3(0.30, 0.62, 1.0) * fresnel * (0.25 + 0.75 * dayFactor) * 0.55;

    vec3 litDay = dayCol * (0.06 + diffuse * 1.18) + vec3(0.75, 0.88, 1.0) * spec + rimCol;
    vec3 litNight = nightCol * 1.65 * (1.0 - dayFactor);

    // Warm golden scattering right along the terminator
    float terminator = exp(-pow(ndl * 6.5, 2.0)) * 0.14;
    vec3 finalCol = mix(litNight, litDay, dayFactor) + vec3(0.95, 0.52, 0.24) * terminator * (1.0 - oceanMask * 0.5);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

// Saturn ring shader with subtle planet shadow across the far side of the rings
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
  uniform vec3 uSunPos;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vec4 tex = texture2D(uRingMap, vUv);
    vec3 sunDir = normalize(uSunPos - uPlanetCenter);
    vec3 rel = vWorldPos - uPlanetCenter;
    float alongSun = dot(rel, sunDir);
    float shadow = 1.0;
    if (alongSun < 0.0) {
      vec3 perp = rel - sunDir * alongSun;
      float d = length(perp);
      shadow = smoothstep(uPlanetRadius * 0.86, uPlanetRadius * 1.04, d) * 0.85 + 0.15;
    }
    gl_FragColor = vec4(tex.rgb * shadow, tex.a * uOpacity);
  }
`;

export interface PlanetMeshProps {
  body: CelestialBody;
  radius: number;
  rotationSpeed?: number;
  sunPosition?: [number, number, number];
  onClick?: () => void;
  onDoubleClick?: () => void;
}

export function PlanetMesh({
  body,
  radius,
  rotationSpeed = 1,
  sunPosition = [0, 0, 0],
  onClick,
  onDoubleClick,
}: PlanetMeshProps) {
  const surfaceRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const segments = GRAPHICS_PRESETS[graphicsQuality].sphereSegments;

  const textures = useMemo(() => getResolvedBodyTextures(body.id), [body.id]);
  const isEarthWithShader = body.id === 'earth' && Boolean(textures.nightMap);

  const earthMaterial = useMemo(() => {
    if (!isEarthWithShader || !textures.nightMap) return null;
    return new THREE.ShaderMaterial({
      uniforms: {
        uDayMap: { value: textures.map },
        uNightMap: { value: textures.nightMap },
        uSunPos: { value: new THREE.Vector3(...sunPosition) },
      },
      vertexShader: EARTH_SURFACE_VERT,
      fragmentShader: EARTH_SURFACE_FRAG,
    });
  }, [isEarthWithShader, textures.map, textures.nightMap]);

  const atmosphereMaterial = useMemo(() => {
    if (!body.hasAtmosphere) return null;
    return new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(body.atmosphereColor || '#4fa8ff') },
        uIntensity: { value: body.atmosphereIntensity ?? 0.65 },
        uSunDir: { value: new THREE.Vector3(1, 0.3, 0.6) },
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
    if (!body.hasRings || !textures.ringMap) return null;
    return new THREE.ShaderMaterial({
      uniforms: {
        uRingMap: { value: textures.ringMap },
        uPlanetCenter: { value: new THREE.Vector3(0, 0, 0) },
        uPlanetRadius: { value: radius },
        uSunPos: { value: new THREE.Vector3(...sunPosition) },
        uOpacity: { value: body.id === 'saturn' ? 0.94 : 0.48 },
      },
      vertexShader: RING_VERT,
      fragmentShader: RING_FRAG,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, [body.hasRings, body.id, textures.ringMap, radius]);

  useEffect(() => {
    return () => {
      earthMaterial?.dispose();
      atmosphereMaterial?.dispose();
      ringGeometry?.dispose();
      ringMaterial?.dispose();
    };
  }, [earthMaterial, atmosphereMaterial, ringGeometry, ringMaterial]);

  const worldCenterTmp = useMemo(() => new THREE.Vector3(), []);
  const sunVecTmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    sunVecTmp.set(sunPosition[0], sunPosition[1], sunPosition[2]);

    if (surfaceRef.current) {
      surfaceRef.current.getWorldPosition(worldCenterTmp);
      if (earthMaterial) {
        earthMaterial.uniforms.uSunPos.value.copy(sunVecTmp);
      }
      if (atmosphereMaterial) {
        atmosphereMaterial.uniforms.uSunDir.value.copy(sunVecTmp).sub(worldCenterTmp).normalize();
      }
      if (ringMaterial) {
        ringMaterial.uniforms.uPlanetCenter.value.copy(worldCenterTmp);
        ringMaterial.uniforms.uSunPos.value.copy(sunVecTmp);
      }
    }

    if (reducedMotion) return;
    const dir = body.rotationPeriodHours < 0 ? -1 : 1;
    const spinBase = Math.min(0.65, 6 / Math.max(8, Math.abs(body.rotationPeriodHours)));
    if (surfaceRef.current) {
      surfaceRef.current.rotation.y += delta * spinBase * rotationSpeed * dir;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * (spinBase * 1.24) * rotationSpeed * dir;
    }
  });

  const tiltRad = (body.axialTiltDeg * Math.PI) / 180;
  const hasCloudLayer = Boolean((body.hasClouds || body.id === 'venus') && textures.cloudMap);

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
      <mesh ref={surfaceRef} material={earthMaterial ?? undefined}>
        <sphereGeometry args={[radius, segments, segments]} />
        {!earthMaterial && (
          <meshStandardMaterial
            map={textures.map}
            bumpMap={textures.bumpMap}
            bumpScale={body.id === 'mercury' || body.id === 'mars' || body.id === 'moon' ? 0.045 : 0.015}
            roughness={body.id === 'earth' ? 0.58 : 0.88}
            metalness={0.03}
          />
        )}
      </mesh>

      {hasCloudLayer && textures.cloudMap && (
        <mesh ref={cloudsRef}>
          <sphereGeometry args={[radius * 1.015, Math.max(24, segments - 8), Math.max(24, segments - 8)]} />
          <meshStandardMaterial
            map={textures.cloudMap}
            transparent
            opacity={body.id === 'venus' ? 0.72 : 0.68}
            blending={body.id === 'earth' ? THREE.AdditiveBlending : THREE.NormalBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {atmosphereMaterial && (
        <mesh material={atmosphereMaterial}>
          <sphereGeometry args={[radius * 1.068, Math.max(24, segments - 8), Math.max(24, segments - 8)]} />
        </mesh>
      )}

      {ringGeometry && ringMaterial && <mesh geometry={ringGeometry} material={ringMaterial} />}
    </group>
  );
}

// Re-export under PlanetRenderer alias as well
export const PlanetRenderer = PlanetMesh;
