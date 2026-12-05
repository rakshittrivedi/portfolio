import { describe, expect, it } from 'vitest';
import { computeSkyStops, lerpHexColor } from '../src/components/TransitEngine/sky';

describe('M3-T01 sky-arc colour transitions', () => {
  it('returns dusk stops at progress=0 and deep night stops at progress=0.5..1', () => {
    expect(computeSkyStops(0)).toEqual(['#1a0533', '#c06c3a', '#f4a261']);
    expect(computeSkyStops(0.5)).toEqual(['#0d1117', '#0d1117', '#0d1117']);
    expect(computeSkyStops(1)).toEqual(['#0d1117', '#0d1117', '#0d1117']);
  });

  it('interpolates smoothly between dusk and night at intermediate progress', () => {
    expect(lerpHexColor('#000000', '#ffffff', 0.5)).toBe('#808080');
    const mid = computeSkyStops(0.25);
    expect(mid[0]).not.toBe('#1a0533');
    expect(mid[0]).not.toBe('#0d1117');
  });
});
