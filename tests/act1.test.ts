import { describe, expect, it } from 'vitest';
import {
  createStationArrivalDetail,
  findCrossedIndices,
  getActiveNarrationIndex,
  getStationsForRevision,
  NARRATION_WAYPOINTS,
  R1_STATIONS,
  STATIONS,
} from '../src/data/stations';
import { ACT1_SCROLL_VIEWPORTS, computeAct1ScrollDistancePx } from '../src/scenes/act1';

describe('M3-T07 station waypoints & act1 engine', () => {
  it('defines the 4 ordered Act I stations with monotonic scrollProgress', () => {
    expect(STATIONS.map((s) => s.name)).toEqual([
      'Noise Junction',
      'Signal Pass',
      'The Workshop',
      'Everywhere',
    ]);
    for (let i = 1; i < STATIONS.length; i++) {
      expect(STATIONS[i]!.scrollProgress).toBeGreaterThan(STATIONS[i - 1]!.scrollProgress);
    }
    expect(STATIONS[0]?.pulseConfig.revealWidth).toBe(80);
    expect(STATIONS[0]?.pulseConfig.durationMs).toBe(1800);
  });

  it('builds stationArrival detail with accurate NOW and NEXT names', () => {
    expect(createStationArrivalDetail(STATIONS, 0)).toEqual({
      stationIndex: 0,
      name: 'Noise Junction',
      nextName: 'Signal Pass',
    });
    expect(createStationArrivalDetail(STATIONS, 3)).toEqual({
      stationIndex: 3,
      name: 'Everywhere',
      nextName: null,
    });
    expect(createStationArrivalDetail(STATIONS, 99)).toBeNull();
  });

  it('detects crossed waypoints, narration bands, and 600vh Act I distance', () => {
    const thresholds = STATIONS.map((s) => s.scrollProgress);
    expect(findCrossedIndices(-1, 0, thresholds)).toEqual([]);
    expect(findCrossedIndices(0.1, 0.45, thresholds)).toEqual([0, 1]);
    expect(findCrossedIndices(0.5, 0.2, thresholds)).toEqual([]);

    expect(getActiveNarrationIndex(0.1, NARRATION_WAYPOINTS)).toBe(-1);
    expect(getActiveNarrationIndex(0.25, NARRATION_WAYPOINTS)).toBe(0);
    expect(getActiveNarrationIndex(0.6, NARRATION_WAYPOINTS)).toBe(1);

    expect(ACT1_SCROLL_VIEWPORTS).toBe(6);
    expect(computeAct1ScrollDistancePx(800)).toBe(4800);
  });

  it('returns R1 station route cleanly when R1 revision is active', () => {
    expect(getStationsForRevision(false)).toBe(STATIONS);
    expect(getStationsForRevision(true)).toBe(R1_STATIONS);
    expect(R1_STATIONS.map((s) => s.name)).toEqual([
      'Udaipur Platform',
      'Moonlit Viaduct',
      'The Workshop',
      'Control Cabin',
    ]);
  });
});
