import chromeJson from '../../content/chrome.json';
import type { StationArrivalDetail } from '../components/HUD/HUD';
import type { PulseConfig } from '../components/TransitEngine/pulse';

export interface Station {
  id: string;
  name: string;
  scrollProgress: number;
  pulseConfig: PulseConfig;
}

export interface NarrationWaypoint {
  index: number;
  scrollProgress: number;
  exitProgress: number;
}

const DEFAULT_PULSE_BASE = {
  maxRadius: 1600,
  durationMs: 1800,
  easing: 'easeOutExpo' as const,
  revealWidth: 80,
};

export const STATIONS: readonly Station[] = [
  {
    id: 'noise-junction',
    name: 'Noise Junction',
    scrollProgress: 0.14,
    pulseConfig: {
      originX: 0.28,
      originY: 0.62,
      ...DEFAULT_PULSE_BASE,
    },
  },
  {
    id: 'signal-pass',
    name: 'Signal Pass',
    scrollProgress: 0.42,
    pulseConfig: {
      originX: 0.56,
      originY: 0.52,
      ...DEFAULT_PULSE_BASE,
    },
  },
  {
    id: 'the-workshop',
    name: 'The Workshop',
    scrollProgress: 0.7,
    pulseConfig: {
      originX: 0.68,
      originY: 0.48,
      ...DEFAULT_PULSE_BASE,
    },
  },
  {
    id: 'everywhere',
    name: 'Everywhere',
    scrollProgress: 0.94,
    pulseConfig: {
      originX: 0.5,
      originY: 0.45,
      ...DEFAULT_PULSE_BASE,
      maxRadius: 1800,
    },
  },
];

export const NARRATION_WAYPOINTS: readonly NarrationWaypoint[] = [
  {
    index: 0,
    scrollProgress: 0.2,
    exitProgress: 0.38,
  },
  {
    index: 1,
    scrollProgress: 0.54,
    exitProgress: 0.72,
  },
];

export const R1_STATIONS: readonly Station[] = [
  {
    id: chromeJson.stations[0]?.id ?? 'udaipur-platform',
    name: chromeJson.stations[0]?.name ?? 'Udaipur Platform',
    scrollProgress: 0.14,
    pulseConfig: {
      originX: 0.56,
      originY: 0.54,
      ...DEFAULT_PULSE_BASE,
    },
  },
  {
    id: chromeJson.stations[1]?.id ?? 'moonlit-viaduct',
    name: chromeJson.stations[1]?.name ?? 'Moonlit Viaduct',
    scrollProgress: 0.42,
    pulseConfig: {
      originX: 0.56,
      originY: 0.54,
      ...DEFAULT_PULSE_BASE,
    },
  },
  {
    id: chromeJson.stations[2]?.id ?? 'the-workshop',
    name: chromeJson.stations[2]?.name ?? 'The Workshop',
    scrollProgress: 0.7,
    pulseConfig: {
      originX: 0.56,
      originY: 0.54,
      ...DEFAULT_PULSE_BASE,
    },
  },
  {
    id: chromeJson.stations[3]?.id ?? 'control-cabin',
    name: chromeJson.stations[3]?.name ?? 'Control Cabin',
    scrollProgress: 0.94,
    pulseConfig: {
      originX: 0.56,
      originY: 0.54,
      ...DEFAULT_PULSE_BASE,
      maxRadius: 1800,
    },
  },
];

/**
 * Returns the Act I station sequence matching the active revision flag.
 */
export function getStationsForRevision(r1Enabled: boolean): readonly Station[] {
  return r1Enabled ? R1_STATIONS : STATIONS;
}

/**
 * Builds the `stationArrival` event payload for a given station index.
 */
export function createStationArrivalDetail(
  stations: readonly Station[],
  stationIndex: number,
): StationArrivalDetail | null {
  const station = stations[stationIndex];
  if (!station) {
    return null;
  }
  const nextStation = stations[stationIndex + 1];
  return {
    stationIndex,
    name: station.name,
    nextName: nextStation ? nextStation.name : null,
  };
}

/**
 * Returns indices of threshold waypoints crossed while advancing from prevProgress to nextProgress.
 */
export function findCrossedIndices(
  prevProgress: number,
  nextProgress: number,
  thresholds: readonly number[],
): number[] {
  if (nextProgress < prevProgress) {
    return [];
  }
  const crossed: number[] = [];
  for (let i = 0; i < thresholds.length; i++) {
    const threshold = thresholds[i];
    if (threshold !== undefined && prevProgress < threshold && nextProgress >= threshold) {
      crossed.push(i);
    }
  }
  return crossed;
}

/**
 * Returns the active narration index for a scroll progress in 0..1, or -1 if outside bands.
 */
export function getActiveNarrationIndex(
  progress: number,
  waypoints: readonly NarrationWaypoint[] = NARRATION_WAYPOINTS,
): number {
  for (const waypoint of waypoints) {
    if (progress >= waypoint.scrollProgress && progress <= waypoint.exitProgress) {
      return waypoint.index;
    }
  }
  return -1;
}
