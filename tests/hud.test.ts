import { describe, expect, it } from 'vitest';
import {
  computeRouteKm,
  computeSpeedKmh,
  formatKmhValue,
  formatKmValue,
  HUD_PLACEHOLDER,
  resolveR1Telemetry,
  STATION_ARRIVAL_EVENT,
} from '../src/components/HUD/HUD';

describe('M3-T06 / R1-T07 LED HUD & R1 chrome telemetry', () => {
  it('exposes expected placeholder token and event channel', () => {
    expect(HUD_PLACEHOLDER).toBe('── ');
    expect(STATION_ARRIVAL_EVENT).toBe('stationArrival');
  });

  it('derives formatted route km and speed km/h cleanly from scroll deltas', () => {
    expect(computeRouteKm(0, 900)).toBe(0);
    expect(computeRouteKm(1800, 900)).toBe(25);
    expect(formatKmValue(computeRouteKm(1800, 900))).toBe('025.0');

    expect(computeSpeedKmh(0, 16.6)).toBe(0);
    expect(computeSpeedKmh(120, 100)).toBeGreaterThan(0);
    expect(computeSpeedKmh(5000, 16)).toBeLessThanOrEqual(160);
    expect(formatKmhValue(84.4)).toBe('084');
  });

  it('resolves R1 station telemetry continuously without dashes or Everywhere', () => {
    const stations = [
      { name: 'Udaipur Platform', scrollProgress: 0 },
      { name: 'Moonlit Viaduct', scrollProgress: 0.35 },
      { name: 'The Workshop', scrollProgress: 0.72 },
      { name: 'Control Cabin', scrollProgress: 0.96 },
    ];
    const start = resolveR1Telemetry(0, 6000, 1000, stations);
    expect(start.currentName).toBe('Udaipur Platform');
    expect(start.nextName).toBe('Moonlit Viaduct');
    expect(start.km).toBe(0);

    const mid = resolveR1Telemetry(2500, 6000, 1000, stations);
    expect(mid.currentName).toBe('Moonlit Viaduct');
    expect(mid.nextName).toBe('The Workshop');
    expect(mid.km).toBe(20);

    const end = resolveR1Telemetry(5000, 6000, 1000, stations);
    expect(end.currentName).toBe('Control Cabin');
    expect(end.nextName).toBeNull();
    expect(end.km).toBe(40);
  });
});
