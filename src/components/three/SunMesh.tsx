import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getGlowSpriteTexture } from '@/lib/textures';
import { loadCachedTexture } from '@/lib/realTextures';

const SUN_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SUN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uSunMap;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec2 drift1 = vec2(uTime * 0.008, uTime * 0.003);
    vec2 drift2 = vec2(-uTime * 0.005, uTime * 0.004);
    vec3 s1 = texture2D(uSunMap, vUv + drift1).rgb;
    vec3 s2 = texture2D(uSunMap, vUv * 1.02 + drift2).rgb;
    vec3 col = mix(s1, s2, 0.35) * 1.42;

    float rim = 1.0 - max(dot(vNormal, vViewDir), 0.0);
    // Realistic limb darkening + bright chromospheric rim glow
    col *= mix(1.12, 0.72, pow(rim, 1.4));
    col += vec3(1.25, 0.48, 0.1) * pow(rim, 3.0) * 1.2;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function SunMesh({ radius = 3.1, onClick }: { radius?: number; onClick?: () => void }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowTex = useMemo(() => getGlowSpriteTexture(), []);
  const sunTex = useMemo(() => loadCachedTexture('/textures/2k_sun.jpg', true), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSunMap: { value: sunTex },
        },
        vertexShader: SUN_VERT,
        fragmentShader: SUN_FRAG,
        toneMapped: false,
      }),
    [sunTex]
  );

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((_, delta) => {
    material.uniforms.uTime.value += delta;
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.035;
    }
  });

  return (
    <group onClick={onClick}>
      <mesh ref={meshRef} material={material}>
        <sphereGeometry args={[radius, 64, 64]} />
      </mesh>
      <sprite scale={[radius * 4.8, radius * 4.8, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#ffad4d"
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <pointLight intensity={3.4} distance={400} decay={0.28} color="#fff6e6" />
    </group>
  );
}
