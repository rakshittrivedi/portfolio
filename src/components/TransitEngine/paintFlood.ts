import { createDPICanvas, pauseOffScreen } from '../../lib/canvas';
import { prefersReducedMotion } from '../../lib/reduced-motion';

export const FLOOD_DURATION_MS = 1200;
export const DEFAULT_FLOOD_COLOR = '#f4a261';

// Station arrival warm-amber placeholder palette (M3 procedural pass)
export const STATION_FLOOD_COLORS: readonly string[] = [
  DEFAULT_FLOOD_COLOR,
  DEFAULT_FLOOD_COLOR,
  DEFAULT_FLOOD_COLOR,
  DEFAULT_FLOOD_COLOR,
];

/**
 * Quadratic ease-out curve (`easeOutQuad` per design.md § 4.4 & § 12).
 */
export function easeOutQuad(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - (1 - clamped) * (1 - clamped);
}

/**
 * Returns the colour wash placeholder for a station index (falls back to warm amber #f4a261).
 */
export function getFloodColorForStation(stationIndex: number): string {
  if (!Number.isInteger(stationIndex) || stationIndex < 0) {
    return DEFAULT_FLOOD_COLOR;
  }
  return STATION_FLOOD_COLORS[stationIndex] ?? DEFAULT_FLOOD_COLOR;
}

export interface PaintFloodHandle {
  element: HTMLElement;
  canvas: HTMLCanvasElement;
  triggerFlood: (stationIndex: number) => Promise<void>;
  clearFlood: () => void;
  destroy: () => void;
}

let activePaintFloodHandle: PaintFloodHandle | null = null;

/**
 * Triggers the station-arrival paint flood on Layer 5.
 * Resolves immediately when no flood layer is mounted in headless tests.
 */
export function triggerFlood(stationIndex: number): Promise<void> {
  if (!activePaintFloodHandle) {
    return Promise.resolve();
  }
  return activePaintFloodHandle.triggerFlood(stationIndex);
}

function drawFloodFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
  progress: number,
): void {
  const eased = easeOutQuad(progress);

  ctx.clearRect(0, 0, width, height);
  ctx.save();

  // Seed destination alpha over the horizon & silhouette band with soft transparency
  // so `source-atop` replaces RGB with pure warm amber without opaque white bleed.
  const maskGrad = ctx.createLinearGradient(0, height * 0.22, 0, height);
  maskGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  maskGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)');
  maskGrad.addColorStop(1, 'rgba(255, 255, 255, 0.28)');

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = eased;
  ctx.fillStyle = maskGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

/**
 * Mounts the Layer 5 paint-flood canvas above the radar pulse layer.
 */
export function mountPaintFloodLayer(container: HTMLElement): PaintFloodHandle {
  const wrapper = document.createElement('div');
  wrapper.className = 'transit-layer transit-paint-flood';
  wrapper.style.position = 'absolute';
  wrapper.style.inset = '0';
  wrapper.style.zIndex = '5';
  wrapper.style.pointerEvents = 'none';
  wrapper.setAttribute('aria-hidden', 'true');
  container.appendChild(wrapper);

  const dpiCanvas = createDPICanvas(wrapper);
  let paused = false;
  let rafId: number | null = null;
  let pendingResolve: (() => void) | null = null;
  let settledStationIndex: number | null = null;

  const cancelRunningAnimation = (): void => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (pendingResolve) {
      const resolve = pendingResolve;
      pendingResolve = null;
      resolve();
    }
  };

  const clearFlood = (): void => {
    settledStationIndex = null;
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;
    if (width <= 0 || height <= 0) {
      return;
    }
    dpiCanvas.ctx.clearRect(0, 0, width, height);
  };

  const handleResize = (): void => {
    if (settledStationIndex === null || paused) {
      return;
    }
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;
    if (width > 0 && height > 0) {
      drawFloodFrame(dpiCanvas.ctx, width, height, getFloodColorForStation(settledStationIndex), 1);
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('resize', handleResize);
  }

  const stopObserver = pauseOffScreen(
    dpiCanvas.canvas,
    () => {
      paused = true;
    },
    () => {
      paused = false;
    },
  );

  const runFlood = (stationIndex: number): Promise<void> => {
    cancelRunningAnimation();

    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;
    const color = getFloodColorForStation(stationIndex);

    if (width <= 0 || height <= 0) {
      return Promise.resolve();
    }

    if (prefersReducedMotion()) {
      settledStationIndex = stationIndex;
      drawFloodFrame(dpiCanvas.ctx, width, height, color, 1);
      return Promise.resolve();
    }

    settledStationIndex = stationIndex;
    return new Promise<void>((resolve) => {
      pendingResolve = resolve;
      const startTime = performance.now();

      const step = (now: number): void => {
        const curWidth = wrapper.clientWidth || width;
        const curHeight = wrapper.clientHeight || height;
        const elapsed = now - startTime;
        const t = Math.max(0, Math.min(1, elapsed / FLOOD_DURATION_MS));

        if (!paused) {
          drawFloodFrame(dpiCanvas.ctx, curWidth, curHeight, color, t);
        }

        if (t >= 1) {
          rafId = null;
          pendingResolve = null;
          resolve();
          return;
        }

        rafId = requestAnimationFrame(step);
      };

      rafId = requestAnimationFrame(step);
    });
  };

  const handle: PaintFloodHandle = {
    element: wrapper,
    canvas: dpiCanvas.canvas,
    triggerFlood: runFlood,
    clearFlood,
    destroy() {
      cancelRunningAnimation();
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize);
      }
      stopObserver();
      dpiCanvas.destroy();
      wrapper.remove();
      if (activePaintFloodHandle === handle) {
        activePaintFloodHandle = null;
      }
    },
  };

  activePaintFloodHandle = handle;
  return handle;
}
