import { describe, expect, it } from 'vitest';
import {
  createParticles,
  DESKTOP_PARTICLE_COUNT,
  getParticleCount,
  MOBILE_PARTICLE_COUNT,
  stepParticles,
} from '../src/components/TransitEngine/particles';

describe('M3-T05 dust/rain particles', () => {
  it('selects 60 desktop particles, 20 mobile particles, and 0 for reduced motion', () => {
    expect(getParticleCount(1280, false)).toBe(DESKTOP_PARTICLE_COUNT);
    expect(getParticleCount(768, false)).toBe(60);
    expect(getParticleCount(390, false)).toBe(MOBILE_PARTICLE_COUNT);
    expect(getParticleCount(767, false)).toBe(20);
    expect(getParticleCount(1280, true)).toBe(0);
    expect(getParticleCount(390, true)).toBe(0);
  });

  it('creates particles with 1-2px radius and wraps coordinates cleanly across edges', () => {
    const particles = createParticles(20, 800, 600);
    expect(particles).toHaveLength(20);
    for (const p of particles) {
      expect(p.radius).toBeGreaterThanOrEqual(1);
      expect(p.radius).toBeLessThanOrEqual(2);
    }

    const edgeCase = [{ x: 2, y: 598, vx: -100, vy: 100, radius: 1.5, alpha: 0.5 }];
    stepParticles(edgeCase, 800, 600, 0.1);
    expect(edgeCase[0]!.x).toBeGreaterThanOrEqual(0);
    expect(edgeCase[0]!.x).toBeLessThan(800);
    expect(edgeCase[0]!.y).toBeGreaterThanOrEqual(0);
    expect(edgeCase[0]!.y).toBeLessThan(600);
  });
});
