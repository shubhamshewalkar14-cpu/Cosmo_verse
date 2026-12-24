import { describe, it, expect } from 'vitest';
import { SOLAR_SYSTEM_DATA } from '@/data/planets';
import { SPACE_MISSIONS } from '@/data/missions';
import { GALAXIES_DATA } from '@/data/galaxies';
import { BLACK_HOLE_PRESETS } from '@/data/blackHoles';
import { ENCYCLOPEDIA_ENTRIES } from '@/data/encyclopedia';
import { SANDBOX_PRESETS } from '@/data/sandboxPresets';

describe('Astronomy Dataset Integrity', () => {
  it('contains Sun, all 8 planets, and Pluto with valid physical metrics', () => {
    expect(SOLAR_SYSTEM_DATA).toHaveLength(10);
    for (const body of SOLAR_SYSTEM_DATA) {
      expect(body.diameterKm).toBeGreaterThan(0);
      expect(body.surfaceGravityMs2).toBeGreaterThan(0);
      expect(body.atmosphere.length).toBeGreaterThan(0);
      expect(body.source.length).toBeGreaterThan(0);
    }
  });

  it('includes ISRO missions alongside NASA/ESA programs', () => {
    const isro = SPACE_MISSIONS.filter((m) => m.isIsro);
    expect(isro.length).toBeGreaterThanOrEqual(4);
    expect(isro.some((m) => m.id === 'chandrayaan-3')).toBe(true);
    expect(isro.some((m) => m.id === 'aditya-l1')).toBe(true);
  });

  it('provides all 5 educational galaxies, black holes, 8 sandbox presets, and encyclopedia entries', () => {
    expect(GALAXIES_DATA).toHaveLength(5);
    expect(BLACK_HOLE_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(SANDBOX_PRESETS).toHaveLength(8);
    expect(ENCYCLOPEDIA_ENTRIES.length).toBeGreaterThanOrEqual(13);
  });
});
