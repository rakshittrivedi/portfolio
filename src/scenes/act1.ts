import { STATION_ARRIVAL_EVENT } from '../components/HUD/HUD';
import { mountNarration } from '../components/TransitEngine/Narration';
import { mountPaintFloodLayer } from '../components/TransitEngine/paintFlood';
import { mountParticlesLayer } from '../components/TransitEngine/particles';
import { mountPulseLayer, type PulseConfig } from '../components/TransitEngine/pulse';
import { mountR1Corridor } from '../components/TransitEngine/r1Corridor';
import { mountSilhouettes } from '../components/TransitEngine/silhouettes';
import { mountSkyLayer } from '../components/TransitEngine/sky';
import { mountWindowReflection } from '../components/TransitEngine/window';
import {
  createStationArrivalDetail,
  findCrossedIndices,
  getActiveNarrationIndex,
  getStationsForRevision,
  NARRATION_WAYPOINTS,
} from '../data/stations';
import { ScrollTrigger } from '../lib/gsap';
import { isR1Enabled } from '../lib/revision';

export const ACT1_SCROLL_VIEWPORTS = 6;
export const ACT1_NARRATION_EVENT = 'act1NarrationTrigger';

export interface Act1NarrationDetail {
  index: number;
  visible: boolean;
}

/**
 * Computes Act I ScrollTrigger scroll distance in px corresponding to `+=600vh`.
 */
export function computeAct1ScrollDistancePx(viewportHeight: number): number {
  const safeVh = Math.max(320, viewportHeight);
  return Math.round(safeVh * ACT1_SCROLL_VIEWPORTS);
}

export interface Act1Handle {
  section: HTMLElement;
  stage: HTMLElement;
  setProgress: (progress: number) => void;
  destroy: () => void;
}

/**
 * Initialises Act I (Night Ride) with all Transit Engine layers, GSAP ScrollTrigger pin/scrub
 * across 600vh, sequential station arrival pulse -> flood -> HUD telemetry dispatch, and
 * narration waypoint triggers.
 */
export function initAct1(mainContainer: HTMLElement): Act1Handle {
  const section = document.createElement('section');
  section.id = 'act-1';
  section.className = 'act1-transit';
  section.dataset.scene = 'act1';
  section.setAttribute('aria-label', 'Act I — The Night Ride');
  section.style.position = 'relative';
  section.style.width = '100%';
  section.style.height = '100vh';
  section.style.minHeight = '100dvh';
  section.style.overflow = 'hidden';
  section.style.backgroundColor = 'var(--color-ink-navy)';

  const stage = document.createElement('div');
  stage.className = 'act1-transit__stage';
  stage.style.position = 'relative';
  stage.style.width = '100%';
  stage.style.height = '100%';
  stage.style.overflow = 'hidden';
  section.appendChild(stage);
  mainContainer.appendChild(section);

  const r1 = isR1Enabled();
  const activeStations = getStationsForRevision(r1);

  const sky = r1 ? null : mountSkyLayer(stage);
  const silhouettes = r1 ? null : mountSilhouettes(stage);
  const pulseLayer = r1 ? null : mountPulseLayer(stage);
  const paintFlood = r1 ? null : mountPaintFloodLayer(stage);
  const particles = r1 ? null : mountParticlesLayer(stage);
  const r1Corridor = r1 ? mountR1Corridor(stage) : null;
  const narration = mountNarration(stage);
  const windowOverlay = mountWindowReflection(stage);

  let lastProgress = -1;
  let arrivalToken = 0;
  let activeNarration = -1;
  let destroyed = false;
  const stationThresholds = activeStations.map((s) => s.scrollProgress);

  const runStationArrival = async (stationIndex: number): Promise<void> => {
    const station = activeStations[stationIndex];
    if (!station || destroyed) {
      return;
    }

    const token = ++arrivalToken;
    const width = stage.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280);
    const height = stage.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720);
    const dynamicMaxRadius = Math.hypot(width, height) * 1.1;

    if (r1Corridor) {
      // Station indicator is shown cleanly in the top HUD (no duplicate floating chip in R1).
    } else if (pulseLayer && paintFlood) {
      const scaledConfig: PulseConfig = {
        ...station.pulseConfig,
        maxRadius: dynamicMaxRadius > 0 ? dynamicMaxRadius : station.pulseConfig.maxRadius,
      };

      await pulseLayer.triggerPulse(scaledConfig);
      if (destroyed || token !== arrivalToken) {
        return;
      }

      void paintFlood.triggerFlood(stationIndex);
    }

    const detail = createStationArrivalDetail(activeStations, stationIndex);
    if (detail && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(STATION_ARRIVAL_EVENT, { detail }));
    }
  };

  const setProgress = (progress: number): void => {
    const clamped = Math.max(0, Math.min(1, progress));
    if (r1Corridor) {
      r1Corridor.setProgress(clamped);
    } else {
      sky?.setProgress(clamped);
      silhouettes?.setProgress(clamped);
    }
    windowOverlay.setProgress(clamped);

    const crossed = findCrossedIndices(lastProgress, clamped, stationThresholds);
    const latestStation = crossed[crossed.length - 1];
    if (latestStation !== undefined) {
      void runStationArrival(latestStation);
    }

    const r1Waypoints = [
      { index: 0, scrollProgress: 0.0, exitProgress: 0.48 },
      { index: 1, scrollProgress: 0.5, exitProgress: 0.98 },
    ];
    const nextNarration = getActiveNarrationIndex(clamped, r1 ? r1Waypoints : NARRATION_WAYPOINTS);
    if (nextNarration !== activeNarration) {
      activeNarration = nextNarration;
      stage.dataset.narrationIndex = String(nextNarration);
      if (typeof window !== 'undefined') {
        const detail: Act1NarrationDetail = {
          index: nextNarration,
          visible: nextNarration >= 0,
        };
        window.dispatchEvent(new CustomEvent(ACT1_NARRATION_EVENT, { detail }));
      }
    }

    lastProgress = clamped;
  };

  const trigger = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: () => `+=${computeAct1ScrollDistancePx(window.innerHeight || 720)}`,
    pin: true,
    scrub: true,
    onUpdate: (self) => {
      setProgress(self.progress);
    },
  });

  setProgress(0);
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      if (!destroyed) {
        ScrollTrigger.refresh();
      }
    });
  }

  return {
    section,
    stage,
    setProgress,
    destroy() {
      destroyed = true;
      arrivalToken++;
      trigger.kill();
      windowOverlay.destroy();
      narration.destroy();
      r1Corridor?.destroy();
      particles?.destroy();
      paintFlood?.destroy();
      pulseLayer?.destroy();
      silhouettes?.destroy();
      sky?.destroy();
      section.remove();
    },
  };
}
