import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ExoplanetRecord } from '@/types/exoplanet';
import { getExoplanetPalette, hashPlanetSeed, starTempToHex } from '@/lib/exoplanetApi';
import { GRAPHICS_PRESETS, useSettingsStore } from '@/store/useSettingsStore';

const EXO_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vLocalPos = normalize(position);
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const EXO_FRAG = /* glsl */ `
  uniform float uSeed;
  uniform float uClassId; // 0=rocky/super, 1=sub-neptune/neptune, 2=gas giant, 3=hot jupiter
  uniform float uIsLava;
  uniform vec3 uBase;
  uniform vec3 uSecondary;
  uniform vec3 uAccent;
  uniform vec3 uStarColor;
  uniform vec3 uSunDir;
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + uSeed * 0.0013);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.08;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = vLocalPos;
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndl = dot(N, L);
    float wrapDiff = max(0.0, (ndl + 0.55) / 1.55);

    vec3 albedo;
    vec3 emissive = vec3(0.0);

    if (uClassId < 0.5) {
      // Rocky / Super-Earth
      float n1 = fbm(p * 3.4);
      float n2 = fbm(p * 8.2 + 2.4);
      float ridge = n1 * 0.72 + n2 * 0.28;
      albedo = mix(uBase, uSecondary, smoothstep(0.36, 0.62, ridge));
      albedo = mix(albedo, uAccent, smoothstep(0.68, 0.9, ridge));
      // Polar frost on cooler rocky worlds
      float lat = abs(p.y);
      if (uIsLava < 0.5 && lat > 0.78 + (n2 - 0.5) * 0.14) {
        albedo = mix(albedo, vec3(0.86, 0.90, 0.95), 0.75);
      }
      // Subtle molten tectonic glow for scorched lava super-Earths (e.g. 55 Cnc e)
      if (uIsLava > 0.5) {
        float cracks = smoothstep(0.62, 0.76, abs(n2 - 0.5) * 2.0) * smoothstep(0.42, 0.6, n1);
        emissive = vec3(1.4, 0.36, 0.08) * cracks * 1.1;
      }
    } else if (uClassId < 1.5) {
      // Sub-Neptune / Neptune-like
      float warp = fbm(p * 3.0) * 0.18;
      float band = sin((p.y + warp) * 14.0) * 0.5 + 0.5;
      float streak = fbm(vec3(p.x * 5.0, p.y * 10.0, p.z * 5.0));
      albedo = mix(uBase, uSecondary, band * 0.65 + streak * 0.35);
      albedo = mix(albedo, uAccent, smoothstep(0.68, 0.92, streak) * 0.55);
    } else if (uClassId < 2.5) {
      // Gas Giant
      float turb = fbm(p * 4.5) * 0.16;
      float b = sin((p.y + turb) * 22.0) * 0.5 + 0.5;
      float storm = fbm(vec3(p.x * 6.5, p.y * 12.0, p.z * 6.5));
      albedo = mix(uBase, uSecondary, b * 0.7 + storm * 0.3);
      albedo = mix(albedo, uAccent, smoothstep(0.62, 0.88, b * storm) * 0.7);
    } else {
      // Hot Jupiter (tidally heated dark bands + incandescent day-side glow)
      float turb = fbm(p * 5.0) * 0.22;
      float b = sin((p.y + turb) * 18.0) * 0.5 + 0.5;
      float thermal = fbm(p * 6.2 + 1.5);
      albedo = mix(uBase, uSecondary, b * 0.65 + thermal * 0.35);
      float hotGlow = smoothstep(0.55, 0.88, b * 0.5 + thermal * 0.6);
      emissive = uAccent * hotGlow * (0.45 + 0.65 * max(ndl, 0.0));
    }

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 rim = uStarColor * fresnel * 0.38;
    vec3 col = albedo * uStarColor * (0.32 + 0.98 * wrapDiff) + emissive + rim;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const ATMOS_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOS_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float f = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 3.0);
    gl_FragColor = vec4(uColor, f * uIntensity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function ExoplanetRenderer({
  planet,
  radius = 1.9,
  rotationSpeed = 0.28,
}: {
  planet: ExoplanetRecord;
  radius?: number;
  rotationSpeed?: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const segments = GRAPHICS_PRESETS[graphicsQuality].sphereSegments;

  const palette = useMemo(() => getExoplanetPalette(planet), [planet]);
  const starHex = useMemo(() => starTempToHex(planet.st_teff), [planet.st_teff]);
  const seed = useMemo(() => hashPlanetSeed(planet.pl_name), [planet.pl_name]);

  const classId =
    planet.planet_class === 'Hot Jupiter'
      ? 3.0
      : planet.planet_class === 'Gas Giant'
        ? 2.0
        : planet.planet_class === 'Neptune-like' || planet.planet_class === 'Sub-Neptune'
          ? 1.0
          : 0.0;

  const isLava = planet.pl_eqt !== null && planet.pl_eqt >= 900 && classId === 0.0 ? 1.0 : 0.0;

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSeed: { value: seed },
          uClassId: { value: classId },
          uIsLava: { value: isLava },
          uBase: { value: new THREE.Color(palette.base) },
          uSecondary: { value: new THREE.Color(palette.secondary) },
          uAccent: { value: new THREE.Color(palette.accent) },
          uStarColor: { value: new THREE.Color(starHex).lerp(new THREE.Color('#ffffff'), 0.35) },
          uSunDir: { value: new THREE.Vector3(0.75, 0.3, 0.6).normalize() },
        },
        vertexShader: EXO_VERT,
        fragmentShader: EXO_FRAG,
      }),
    [seed, classId, isLava, palette, starHex]
  );

  const atmosMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(palette.atmosphere) },
          uIntensity: { value: classId >= 2 ? 0.68 : 0.56 },
        },
        vertexShader: ATMOS_VERT,
        fragmentShader: ATMOS_FRAG,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [palette.atmosphere, classId]
  );

  useEffect(() => {
    return () => {
      mat.dispose();
      atmosMat.dispose();
    };
  }, [mat, atmosMat]);

  useFrame((_, delta) => {
    if (!reducedMotion && meshRef.current) {
      meshRef.current.rotation.y += delta * rotationSpeed;
    }
  });

  return (
    <group rotation={[0, 0, ((seed % 28) - 14) * (Math.PI / 180)]}>
      <mesh ref={meshRef} material={mat}>
        <sphereGeometry args={[radius, segments, segments]} />
      </mesh>
      <mesh material={atmosMat}>
        <sphereGeometry args={[radius * 1.075, Math.max(24, segments - 12), Math.max(24, segments - 12)]} />
      </mesh>
      {palette.hasRings && (
        <mesh rotation={[Math.PI / 2 - 0.08, 0, 0]}>
          <ringGeometry args={[radius * 1.38, radius * 2.08, 96]} />
          <meshBasicMaterial color={palette.secondary} transparent opacity={0.42} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
