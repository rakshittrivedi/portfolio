import { describe, expect, it } from 'vitest';
import { gsap, MotionPathPlugin, ScrollTrigger } from '../src/lib/gsap';

describe('M1-T03 gsap setup', () => {
  it('exports gsap with a valid version and registered plugins', () => {
    expect(gsap.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(ScrollTrigger).toBeDefined();
    expect(MotionPathPlugin).toBeDefined();
  });
});
