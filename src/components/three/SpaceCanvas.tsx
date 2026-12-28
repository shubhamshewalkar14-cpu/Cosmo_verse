import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { GRAPHICS_PRESETS, useSettingsStore } from '@/store/useSettingsStore';
import { WebGLBoundary } from '@/components/three/WebGLBoundary';

interface SpaceCanvasProps {
  children: React.ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  className?: string;
  enableBloom?: boolean;
  bloomThreshold?: number;
}

export function SpaceCanvas({
  children,
  cameraPosition = [0, 22, 46],
  fov = 45,
  className = 'h-full w-full',
  enableBloom = true,
  bloomThreshold = 0.72,
}: SpaceCanvasProps) {
  const [lost, setLost] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const node = container.current;
    const onLost = () => setLost(true);
    node?.addEventListener('webglcontextlost', onLost, true);
    let inView = true;
    const sync = () => setVisible(inView && !document.hidden);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    if (container.current) observer?.observe(container.current);
    document.addEventListener('visibilitychange', sync);
    return () => {
      node?.removeEventListener('webglcontextlost', onLost, true);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const bloomIntensity = useSettingsStore((s) => s.bloomIntensity);
  const preset = GRAPHICS_PRESETS[graphicsQuality];
  const useBloom = enableBloom && preset.enableBloom && bloomIntensity > 0.02;

  if (lost) throw new Error('WebGL context lost');
  return (
    <WebGLBoundary>
      <div ref={container} className={className}>
        <Canvas
          frameloop={visible ? 'always' : 'never'}
          camera={{ position: cameraPosition, fov, near: 0.1, far: 1200 }}
          dpr={preset.dpr}
          gl={{
            antialias: preset.antialias,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
            outputColorSpace: THREE.SRGBColorSpace,
            powerPreference: 'high-performance',
          }}
          style={{ background: '#02040a' }}
        >
          <color attach="background" args={['#02040a']} />
          {children}
          {useBloom && (
            <EffectComposer multisampling={0}>
              <Bloom
                mipmapBlur={preset.bloomMipmapBlur}
                luminanceThreshold={bloomThreshold}
                intensity={bloomIntensity * 0.85}
              />
            </EffectComposer>
          )}
        </Canvas>
      </div>
    </WebGLBoundary>
  );
}
