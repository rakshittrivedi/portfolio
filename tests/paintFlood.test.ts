import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FLOOD_COLOR,
  easeOutQuad,
  FLOOD_DURATION_MS,
  getFloodColorForStation,
  triggerFlood,
} from '../src/components/TransitEngine/paintFlood';

describe('M3-T04 paint-flood system', () => {
  it('uses warm amber placeholder colour and 1200ms flood duration', () => {
    expect(FLOOD_DURATION_MS).toBe(1200);
    expect(DEFAULT_FLOOD_COLOR).toBe('#f4a261');
    expect(getFloodColorForStation(0)).toBe('#f4a261');
    expect(getFloodColorForStation(3)).toBe('#f4a261');
    expect(getFloodColorForStation(-1)).toBe('#f4a261');
    expect(getFloodColorForStation(99)).toBe('#f4a261');
  });

  it('evaluates easeOutQuad accurately across 0..1', () => {
    expect(easeOutQuad(0)).toBe(0);
    expect(easeOutQuad(0.5)).toBeCloseTo(0.75, 6);
    expect(easeOutQuad(1)).toBe(1);
    expect(easeOutQuad(1.5)).toBe(1);
  });

  it('resolves triggerFlood cleanly when no flood canvas is mounted', async () => {
    await expect(triggerFlood(0)).resolves.toBeUndefined();
  });
});
