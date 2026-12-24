export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type UnitSystem = 'metric' | 'imperial';
export type ScaleMode = 'educational' | 'realistic';
export type LearningMode = 'beginner' | 'advanced';

export interface UserSettings {
  graphicsQuality: GraphicsQuality;
  starDensity: number; // 0.25 to 1.5
  bloomIntensity: number; // 0 to 1.5
  showLabels: boolean;
  showOrbits: boolean;
  cameraSensitivity: number; // 0.3 to 2.0
  animationSpeed: number; // 0.1 to 5.0
  soundEffects: boolean;
  backgroundAudio: boolean;
  reducedMotion: boolean;
  unitSystem: UnitSystem;
  scaleMode: ScaleMode;
  learningMode: LearningMode;
  sidebarCollapsed: boolean;
  showFpsMonitor: boolean;
}

export interface GraphicsPresetConfig {
  dpr: [number, number];
  starCount: number;
  enableBloom: boolean;
  bloomMipmapBlur: boolean;
  asteroidCount: number;
  galaxyStars: number;
  sphereSegments: number;
  antialias: boolean;
}
