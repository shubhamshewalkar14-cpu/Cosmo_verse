import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { SOLAR_SYSTEM_DATA } from '@/data/planets';
import type { CelestialBody } from '@/types/astronomy';
import { computeKeplerOrbitPosition, generateOrbitPoints } from '@/lib/orbitalMath';
import { loadCachedTexture } from '@/lib/realTextures';
import { Starfield } from '@/components/three/Starfield';
import { SunMesh } from '@/components/three/SunMesh';
import { PlanetMesh } from '@/components/three/PlanetMesh';
import { AsteroidBelt } from '@/components/three/AsteroidBelt';
import { useSettingsStore } from '@/store/useSettingsStore';
import { soundEngine } from '@/lib/sound';

export type SolarCameraPreset = 'perspective' | 'top' | 'cinematic';

interface SolarSystemSceneProps {
  selectedId: string;
  followId: string | null;
  playing: boolean;
  timeSpeed: number;
  simDaysRef: React.MutableRefObject<number>;
  showOrbits: boolean;
  orbitOpacity: number;
  showLabels: boolean;
  scaleMode: 'educational' | 'realistic';
  cameraPreset: SolarCameraPreset;
  presetSignal: number;
  flightMode: boolean;
  touchKeys: React.RefObject<Set<string>>;
  onFlightTelemetry?: (speed: number, targetDist: number) => void;
  onSelect: (body: CelestialBody) => void;
  resetSignal: number;
}

function PlanetOrbitNode({
  body,
  scaleMode,
  simDaysRef,
  selected,
  showOrbits,
  orbitOpacity,
  showLabels,
  positionsMap,
  onSelect,
  onFocus,
}: {
  body: CelestialBody;
  scaleMode: 'educational' | 'realistic';
  simDaysRef: React.MutableRefObject<number>;
  selected: boolean;
  showOrbits: boolean;
  orbitOpacity: number;
  showLabels: boolean;
  positionsMap: React.MutableRefObject<Record<string, THREE.Vector3>>;
  onSelect: (body: CelestialBody) => void;
  onFocus: (body: CelestialBody) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const moonGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const soundEffects = useSettingsStore((s) => s.soundEffects);

  const orbitRadius = scaleMode === 'realistic' ? body.realisticOrbitRadius : body.educationalOrbitRadius;
  const visualRadius = scaleMode === 'realistic' ? body.realisticRadius : body.educationalRadius;

  const orbitPoints = useMemo(
    () => generateOrbitPoints(orbitRadius, body.eccentricity, body.inclinationDeg, 160),
    [orbitRadius, body.eccentricity, body.inclinationDeg]
  );

  const phaseOffset = useMemo(() => {
    const map: Record<string, number> = {
      mercury: 0.4,
      venus: 1.9,
      earth: 0.85,
      mars: 2.6,
      jupiter: 4.1,
      saturn: 5.2,
      uranus: 1.2,
      neptune: 3.4,
      pluto: 4.9,
    };
    return map[body.id] ?? 0;
  }, [body.id]);

  const moonTex = useMemo(() => loadCachedTexture('/textures/2k_moon.jpg', true), []);

  useFrame(() => {
    if (!groupRef.current) return;
    const days = simDaysRef.current;
    const period = Math.max(1, body.orbitalPeriodDays);
    const meanAnomaly = ((days / period) * Math.PI * 2 + phaseOffset) % (Math.PI * 2);
    const pos = computeKeplerOrbitPosition(orbitRadius, body.eccentricity, body.inclinationDeg, meanAnomaly);
    groupRef.current.position.set(pos.x, pos.y, pos.z);
    positionsMap.current[body.id] = groupRef.current.position;

    body.majorMoons.forEach((moon, idx) => {
      const mRef = moonGroupRefs.current[idx];
      if (!mRef) return;
      const mAngle =
        (days / Math.max(0.25, Math.abs(moon.orbitalPeriodDays))) * Math.PI * 2 * (moon.orbitalPeriodDays < 0 ? -1 : 1) +
        idx * 1.6;
      const mr = scaleMode === 'realistic' ? moon.visualOrbitRadius * 0.45 : moon.visualOrbitRadius;
      mRef.position.set(Math.cos(mAngle) * mr, 0, Math.sin(mAngle) * mr);
    });
  });

  const handleClick = () => {
    soundEngine.playSelect(soundEffects);
    onSelect(body);
  };

  return (
    <group>
      {showOrbits && (
        <Line
          points={orbitPoints}
          color={selected ? body.accentColor : '#38bdf8'}
          lineWidth={selected ? 2.0 : 0.9}
          transparent
          opacity={selected ? Math.min(1, orbitOpacity * 2.5) : orbitOpacity}
        />
      )}

      <group ref={groupRef}>
        <PlanetMesh
          body={body}
          radius={visualRadius}
          rotationSpeed={0.9}
          sunPosition={[0, 0, 0]}
          lightingMode="realistic"
          onClick={handleClick}
          onDoubleClick={() => onFocus(body)}
        />

        {selected && (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[visualRadius * 1.38, visualRadius * 1.48, 48]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} side={THREE.DoubleSide} />
          </mesh>
        )}

        {body.majorMoons.map((moon, idx) => {
          const mr = scaleMode === 'realistic' ? moon.visualScaleRadius * 0.45 : moon.visualScaleRadius;
          const mOrbit = scaleMode === 'realistic' ? moon.visualOrbitRadius * 0.45 : moon.visualOrbitRadius;
          return (
            <group key={moon.id}>
              {showOrbits && (
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[mOrbit - 0.008, mOrbit + 0.008, 48]} />
                  <meshBasicMaterial color="#94a3b8" transparent opacity={orbitOpacity * 0.7} side={THREE.DoubleSide} />
                </mesh>
              )}
              <group ref={(el) => { moonGroupRefs.current[idx] = el; }}>
                <mesh>
                  <sphereGeometry args={[mr, 20, 20]} />
                  <meshStandardMaterial map={moonTex} color={moon.color} roughness={0.92} />
                </mesh>
              </group>
            </group>
          );
        })}

        {showLabels && (
          <Html
            position={[0, visualRadius + (scaleMode === 'realistic' ? 0.55 : 0.74), 0]}
            center
            distanceFactor={scaleMode === 'realistic' ? 44 : 36}
            style={{ pointerEvents: 'none' }}
          >
            <button
              type="button"
              onClick={handleClick}
              onDoubleClick={() => onFocus(body)}
              style={{ pointerEvents: 'auto' }}
              className={`whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] tracking-wider transition-all border ${
                selected
                  ? 'border-sky-400/80 bg-sky-500/30 text-white shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                  : 'border-sky-400/20 bg-[#040914]/78 text-slate-200 hover:border-sky-400/60'
              }`}
            >
              {body.name}
            </button>
          </Html>
        )}
      </group>
    </group>
  );
}

export function SolarSystemScene({
  selectedId,
  followId,
  playing,
  timeSpeed,
  simDaysRef,
  showOrbits,
  orbitOpacity,
  showLabels,
  scaleMode,
  cameraPreset,
  presetSignal,
  flightMode,
  touchKeys,
  onFlightTelemetry,
  onSelect,
  resetSignal,
}: SolarSystemSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const cameraSensitivity = useSettingsStore((s) => s.cameraSensitivity);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const positionsMap = useRef<Record<string, THREE.Vector3>>({ sun: new THREE.Vector3(0, 0, 0) });
  const lastResetRef = useRef(resetSignal);
  const lastPresetRef = useRef(presetSignal);
  const keysRef = useRef<Set<string>>(new Set());
  const pressed = (key: string) => keysRef.current.has(key) || touchKeys.current?.has(key);
  const velocityRef = useRef(new THREE.Vector3());
  const flyFramesRef = useRef(0);
  const desiredCamRef = useRef(new THREE.Vector3(0, 28, 58));
  const tmpForward = useRef(new THREE.Vector3());
  const tmpRight = useRef(new THREE.Vector3());
  const tmpUp = useRef(new THREE.Vector3(0, 1, 0));
  const followOffset = useRef(new THREE.Vector3());
  const tmpOrigin = useRef(new THREE.Vector3(0, 0, 0));

  const sun = SOLAR_SYSTEM_DATA[0];
  const planets = SOLAR_SYSTEM_DATA.slice(1);

  // Keyboard listener for Spacecraft Flight Mode (WASD + Q/E + Shift boost)
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keysRef.current.add(e.key.toLowerCase());
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    const reset = () => {
      keysRef.current.clear();
      touchKeys.current?.clear();
    };
    window.addEventListener('blur', reset);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      reset();
      window.removeEventListener('blur', reset);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [touchKeys, flightMode]);

  useFrame((_, delta) => {
    const safeDelta = Math.min(delta, 0.05);
    if (playing) {
      simDaysRef.current += safeDelta * timeSpeed * 12;
    }

    // Handle reset
    if (lastResetRef.current !== resetSignal) {
      lastResetRef.current = resetSignal;
      velocityRef.current.set(0, 0, 0);
      desiredCamRef.current.set(0, scaleMode === 'realistic' ? 46 : 28, scaleMode === 'realistic' ? 98 : 58);
      camera.position.copy(desiredCamRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
      return;
    }

    // Handle camera presets
    if (lastPresetRef.current !== presetSignal) {
      lastPresetRef.current = presetSignal;
      const mult = scaleMode === 'realistic' ? 1.85 : 1;
      if (cameraPreset === 'top') desiredCamRef.current.set(0, 78 * mult, 0.5);
      else if (cameraPreset === 'cinematic') desiredCamRef.current.set(36 * mult, 14 * mult, 46 * mult);
      else desiredCamRef.current.set(0, 28 * mult, 58 * mult);
      flyFramesRef.current = 70;
    }

    if (flightMode) {
      camera.getWorldDirection(tmpForward.current);
      tmpRight.current.crossVectors(tmpForward.current, camera.up).normalize();
      const accel = (pressed('shift') ? 38 : 16) * safeDelta;

      if (pressed('w')) velocityRef.current.addScaledVector(tmpForward.current, accel);
      if (pressed('s')) velocityRef.current.addScaledVector(tmpForward.current, -accel);
      if (pressed('d')) velocityRef.current.addScaledVector(tmpRight.current, accel);
      if (pressed('a')) velocityRef.current.addScaledVector(tmpRight.current, -accel);
      if (pressed('e')) velocityRef.current.addScaledVector(tmpUp.current, accel);
      if (pressed('q')) velocityRef.current.addScaledVector(tmpUp.current, -accel);

      velocityRef.current.multiplyScalar(Math.pow(0.22, safeDelta));
      camera.position.addScaledVector(velocityRef.current, safeDelta * 4);
      if (controlsRef.current) {
        controlsRef.current.target.addScaledVector(velocityRef.current, safeDelta * 4);
        controlsRef.current.update();
      }
      if (onFlightTelemetry) {
        const tgt = positionsMap.current[selectedId] || tmpOrigin.current;
        onFlightTelemetry(velocityRef.current.length(), camera.position.distanceTo(tgt));
      }
      return;
    }

    if (flyFramesRef.current > 0 && controlsRef.current) {
      const alpha = reducedMotion ? 1 : Math.min(1, safeDelta * 4.5);
      camera.position.lerp(desiredCamRef.current, alpha);
      controlsRef.current.target.lerp(tmpOrigin.current, alpha);
      controlsRef.current.update();
      flyFramesRef.current--;
      return;
    }

    if (controlsRef.current && followId) {
      const targetPos = positionsMap.current[followId];
      if (targetPos) {
        const lerpAlpha = reducedMotion ? 1 : Math.min(1, safeDelta * 5);
        const prevTarget = followOffset.current.copy(controlsRef.current.target);
        controlsRef.current.target.lerp(targetPos, lerpAlpha);
        camera.position.add(prevTarget.sub(controlsRef.current.target).negate());
        controlsRef.current.update();
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.32} color="#b8d0ff" />
      <Starfield radius={380} countMultiplier={1.25} />

      <SunMesh
        radius={scaleMode === 'realistic' ? sun.realisticRadius : sun.educationalRadius}
        onClick={() => onSelect(sun)}
      />

      {showLabels && (
        <Html
          position={[0, (scaleMode === 'realistic' ? sun.realisticRadius : sun.educationalRadius) + 1.3, 0]}
          center
          distanceFactor={36}
          style={{ pointerEvents: 'none' }}
        >
          <button
            type="button"
            onClick={() => onSelect(sun)}
            style={{ pointerEvents: 'auto' }}
            className="whitespace-nowrap rounded border border-amber-400/40 bg-[#0d0802]/80 px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-amber-200"
          >
            Sun
          </button>
        </Html>
      )}

      {/* Main Asteroid Belt */}
      <AsteroidBelt
        innerRadius={scaleMode === 'realistic' ? 37 : 17.8}
        outerRadius={scaleMode === 'realistic' ? 46 : 20.6}
        speed={playing ? 0.008 * Math.sign(timeSpeed || 1) : 0}
      />

      {/* Kuiper Belt beyond Neptune */}
      <AsteroidBelt
        innerRadius={scaleMode === 'realistic' ? 148 : 49.5}
        outerRadius={scaleMode === 'realistic' ? 185 : 59.5}
        speed={playing ? 0.0025 * Math.sign(timeSpeed || 1) : 0}
      />

      {planets.map((body) => (
        <PlanetOrbitNode
          key={body.id}
          body={body}
          scaleMode={scaleMode}
          simDaysRef={simDaysRef}
          selected={selectedId === body.id}
          showOrbits={showOrbits}
          orbitOpacity={orbitOpacity}
          showLabels={showLabels}
          positionsMap={positionsMap}
          onSelect={onSelect}
          onFocus={(b) => {
            onSelect(b);
          }}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.65 * cameraSensitivity}
        zoomSpeed={0.95 * cameraSensitivity}
        minDistance={1.5}
        maxDistance={320}
        onStart={() => {
          flyFramesRef.current = 0;
        }}
      />
    </>
  );
}
