import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GraphicsPresetConfig, GraphicsQuality, UserSettings } from '@/types/settings';

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPresetConfig> = {
  low: {
    dpr: [1, 1],
    starCount: 1800,
    enableBloom: false,
    bloomMipmapBlur: false,
    asteroidCount: 350,
    galaxyStars: 9000,
    sphereSegments: 32,
    antialias: false,
  },
  medium: {
    dpr: [1, 1.5],
    starCount: 3500,
    enableBloom: true,
    bloomMipmapBlur: false,
    asteroidCount: 750,
    galaxyStars: 16000,
    sphereSegments: 48,
    antialias: true,
  },
  high: {
    dpr: [1, 2],
    starCount: 6000,
    enableBloom: true,
    bloomMipmapBlur: true,
    asteroidCount: 1200,
    galaxyStars: 26000,
    sphereSegments: 64,
    antialias: true,
  },
  ultra: {
    dpr: [1, 2.5],
    starCount: 9500,
    enableBloom: true,
    bloomMipmapBlur: true,
    asteroidCount: 2000,
    galaxyStars: 38000,
    sphereSegments: 96,
    antialias: true,
  },
};

const DEFAULT_SETTINGS: UserSettings = {
  graphicsQuality: 'medium',
  starDensity: 1,
  bloomIntensity: 0.65,
  showLabels: true,
  showOrbits: true,
  cameraSensitivity: 1,
  animationSpeed: 1,
  soundEffects: false,
  backgroundAudio: false,
  reducedMotion: false,
  unitSystem: 'metric',
  scaleMode: 'educational',
  learningMode: 'beginner',
  sidebarCollapsed: false,
  showFpsMonitor: false,
};

interface SettingsState extends UserSettings {
  updateSetting: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      updateSetting: (key, value) => set({ [key]: value } as Partial<SettingsState>),
      resetSettings: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'cosmoverse-settings-v1',
    }
  )
);
