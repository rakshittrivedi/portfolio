import { describe, expect, it } from 'vitest';
import {
  computePulseRadius,
  DEFAULT_PULSE_CONFIG,
  easeOutExpo,
  triggerPulse,
} from '../src/components/TransitEngine/pulse';

describe('M3-T03 radar-pulse system', () => {
  it('uses design-spec defaults (revealWidth 80px, durationMs 1800, easeOutExpo)', () => {
    expect(DEFAULT_PULSE_CONFIG.revealWidth).toBe(80);
    expect(DEFAULT_PULSE_CONFIG.durationMs).toBe(1800);
    expect(DEFAULT_PULSE_CONFIG.easing).toBe('easeOutExpo');
  });

  it('computes monotonically increasing easeOutExpo pulse radius', () => {
    expect(easeOutExpo(0)).toBeCloseTo(0, 6);
    expect(easeOutExpo(1)).toBe(1);
    const rEarly = computePulseRadius(0.2, 1000);
    const rMid = computePulseRadius(0.5, 1000);
    const rEnd = computePulseRadius(1, 1000);
    expect(rEarly).toBeGreaterThan(700);
    expect(rMid).toBeGreaterThan(rEarly);
    expect(rEnd).toBe(1000);
  });

  it('resolves triggerPulse cleanly when no canvas is mounted in headless context', async () => {
    await expect(
      triggerPulse({
        originX: 0.5,
        originY: 0.5,
        maxRadius: 1200,
        durationMs: 1800,
        easing: 'easeOutExpo',
        revealWidth: 80,
      }),
    ).resolves.toBeUndefined();
  });
});
