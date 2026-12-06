import { describe, expect, it } from 'vitest';
import { ACTIVE_TYPE_SYSTEM, isDevTypeRoute, TYPE_SYSTEMS } from '../src/lib/type-systems';

describe('R1-T04 /dev/type typography systems', () => {
  it('defines all three self-hosted open-licence candidate pairings with 60-70ch body measure', () => {
    expect(TYPE_SYSTEMS.map((s) => s.id)).toEqual([
      'bricolage-instrument',
      'intertight-fraunces',
      'barlow-newsreader',
    ]);
    expect(ACTIVE_TYPE_SYSTEM).toBe('barlow-newsreader');
    expect(TYPE_SYSTEMS.some((s) => s.id === ACTIVE_TYPE_SYSTEM)).toBe(true);
    for (const sys of TYPE_SYSTEMS) {
      expect(sys.licence).toContain('OFL');
      expect(sys.proseSerif.measureCh).toBeGreaterThanOrEqual(60);
      expect(sys.proseSerif.measureCh).toBeLessThanOrEqual(70);
      expect(sys.hudMono.family).toContain('JetBrains Mono');
    }
  });

  it('activates /dev/type strictly in dev mode on /dev/type path', () => {
    expect(isDevTypeRoute(true, '/dev/type')).toBe(true);
    expect(isDevTypeRoute(true, '/dev/type/')).toBe(true);
    expect(isDevTypeRoute(true, '/')).toBe(false);
    expect(isDevTypeRoute(false, '/dev/type')).toBe(false);
  });
});
