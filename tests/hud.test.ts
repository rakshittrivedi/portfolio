import { describe, expect, it } from 'vitest';
import {
  computeRouteKm,
  computeSpeedKmh,
  formatKmhValue,
  formatKmValue,
  HUD_PLACEHOLDER,
  STATION_ARRIVAL_EVENT,
} from '../src/components/HUD/HUD';

describe('M3-T06 LED HUD telemetry', () => {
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
});
