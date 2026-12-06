import { describe, expect, it } from 'vitest';
import { getHotspotVisualMode, WORKSHOP_HOTSPOTS } from '../src/components/Workshop/hotspots';

describe('M4-T02 / R1 Workshop hotspot objects', () => {
  it('defines all six project hotspots matching architecture JSON IDs and icon paths', () => {
    expect(WORKSHOP_HOTSPOTS.map((h) => h.id)).toEqual([
      'neurospeak',
      'eeg-rl',
      'stock',
      'lendiq',
      'urbaniq',
      'geoai',
    ]);
    expect(WORKSHOP_HOTSPOTS.map((h) => h.name)).toEqual([
      'NeuroSpeak',
      'EEG-RL',
      'Stock Predictor',
      'LendIQ',
      'UrbanIQ',
      'Geo AI',
    ]);

    for (const spot of WORKSHOP_HOTSPOTS) {
      expect(spot.paths.length).toBeGreaterThanOrEqual(2);
      expect(spot.paths.length).toBeLessThanOrEqual(3);
      expect(spot.targetScale).toBeGreaterThan(1);
    }
  });

  it('selects wireframe icons in M4 and illustrated SVG props in R1', () => {
    expect(getHotspotVisualMode(false)).toBe('icon');
    expect(getHotspotVisualMode(true)).toBe('r1-prop');
  });
});
