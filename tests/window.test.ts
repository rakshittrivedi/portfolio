import { describe, expect, it } from 'vitest';
import {
  computeReflectionOffsetY,
  WINDOW_REFLECTION_RANGE_PX,
} from '../src/components/TransitEngine/window';

describe('M3-T09 glass window reflection overlay', () => {
  it('computes vertical reflection offset within +/-3px across 0..1 progress', () => {
    expect(WINDOW_REFLECTION_RANGE_PX).toBe(3);
    expect(computeReflectionOffsetY(0, false)).toBe(-3);
    expect(computeReflectionOffsetY(0.5, false)).toBe(0);
    expect(computeReflectionOffsetY(1, false)).toBe(3);
  });

  it('returns 0px reflection shift under prefers-reduced-motion', () => {
    expect(computeReflectionOffsetY(0, true)).toBe(0);
    expect(computeReflectionOffsetY(1, true)).toBe(0);
  });
});
