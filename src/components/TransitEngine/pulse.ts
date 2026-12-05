import { createDPICanvas, pauseOffScreen } from '../../lib/canvas';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { DURATIONS_MS } from '../../lib/tokens';

export interface PulseConfig {
  originX: number;
  originY: number;
  maxRadius: number;
  durationMs: number;
  easing: 'easeOutExpo';
  revealWidth: number;
}

export const DEFAULT_PULSE_CONFIG: Readonly<
  Omit<PulseConfig, 'originX' | 'originY' | 'maxRadius'>
> = {
  durationMs: 1800,
  easing: 'easeOutExpo',
  revealWidth: 80,
};

/**
 * Exponential ease-out curve matching design.md § 4 & § 12.
 */
export function easeOutExpo(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped === 1 ? 1 : 1 - Math.pow(2, -10 * clamped);
}

/**
 * Computes current pulse radius in CSS px at normalized time t (0..1).
 */
export function computePulseRadius(t: number, maxRadius: number): number {
  return Math.max(0, maxRadius) * easeOutExpo(t);
}

export interface PulseLayerHandle {
  element: HTMLElement;
  canvas: HTMLCanvasElement;
  triggerPulse: (config: PulseConfig) => Promise<void>;
  resetVeil: () => void;
  clearVeil: () => void;
  destroy: () => void;
}

let activePulseHandle: PulseLayerHandle | null = null;

/**
 * Triggers a radar-pulse reveal on the active Layer 4 pulse canvas.
 * Resolves immediately when no pulse canvas is mounted or reduced motion is active.
 */
export function triggerPulse(config: PulseConfig): Promise<void> {
  if (!activePulseHandle) {
    return Promise.resolve();
  }
  return activePulseHandle.triggerPulse(config);
}

function drawVeilWithReveal(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  originPxX: number,
  originPxY: number,
  radius: number,
  revealWidth: number,
  progress: number,
): void {
  ctx.clearRect(0, 0, width, height);

  // Night shroud veil that parts cleanly under the radar sweep.
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
  ctx.fillRect(0, 0, width, height);

  if (radius > 0) {
    const innerRadius = Math.max(0, radius - Math.max(1, revealWidth));
    const eraseGrad = ctx.createRadialGradient(
      originPxX,
      originPxY,
      innerRadius,
      originPxX,
      originPxY,
      radius,
    );
    eraseGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    eraseGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.75)');
    eraseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = eraseGrad;
    ctx.beginPath();
    ctx.arc(originPxX, originPxY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint leading-edge ring echo while sweep is actively expanding.
  if (radius > 2 && progress < 0.98) {
    const ringAlpha = Math.max(0, 0.35 * (1 - progress));
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = `rgba(255, 170, 0, ${ringAlpha.toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(originPxX, originPxY, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Mounts Layer 4 radar-pulse canvas above silhouettes.
 */
export function mountPulseLayer(container: HTMLElement): PulseLayerHandle {
  const wrapper = document.createElement('div');
  wrapper.className = 'transit-layer transit-pulse';
  wrapper.style.position = 'absolute';
  wrapper.style.inset = '0';
  wrapper.style.zIndex = '4';
  wrapper.style.pointerEvents = 'none';
  wrapper.setAttribute('aria-hidden', 'true');
  container.appendChild(wrapper);

  const dpiCanvas = createDPICanvas(wrapper);
  let paused = false;
  let rafId: number | null = null;
  let pendingResolve: (() => void) | null = null;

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

  const resetVeil = (): void => {
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;
    if (width <= 0 || height <= 0) {
      return;
    }
    dpiCanvas.ctx.clearRect(0, 0, width, height);
    dpiCanvas.ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    dpiCanvas.ctx.fillRect(0, 0, width, height);
  };

  const clearVeil = (): void => {
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;
    if (width <= 0 || height <= 0) {
      return;
    }
    dpiCanvas.ctx.clearRect(0, 0, width, height);
  };

  const stopObserver = pauseOffScreen(
    dpiCanvas.canvas,
    () => {
      paused = true;
    },
    () => {
      paused = false;
    },
  );

  const runPulse = (config: PulseConfig): Promise<void> => {
    cancelRunningAnimation();

    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;
    if (width <= 0 || height <= 0 || prefersReducedMotion()) {
      clearVeil();
      return Promise.resolve();
    }

    const originPxX = Math.max(0, Math.min(1, config.originX)) * width;
    const originPxY = Math.max(0, Math.min(1, config.originY)) * height;
    const maxRadius = config.maxRadius > 0 ? config.maxRadius : Math.hypot(width, height) * 1.1;
    const durationMs =
      config.durationMs > 0 ? config.durationMs : Math.max(DURATIONS_MS.slow, 1800);
    const revealWidth = config.revealWidth > 0 ? config.revealWidth : 80;

    return new Promise<void>((resolve) => {
      pendingResolve = resolve;
      const startTime = performance.now();

      const step = (now: number): void => {
        const elapsed = now - startTime;
        const t = Math.max(0, Math.min(1, elapsed / durationMs));
        const radius = computePulseRadius(t, maxRadius);

        if (!paused) {
          drawVeilWithReveal(
            dpiCanvas.ctx,
            width,
            height,
            originPxX,
            originPxY,
            radius,
            revealWidth,
            t,
          );
        }

        if (t >= 1) {
          clearVeil();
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

  if (prefersReducedMotion()) {
    clearVeil();
  } else {
    resetVeil();
  }

  const handle: PulseLayerHandle = {
    element: wrapper,
    canvas: dpiCanvas.canvas,
    triggerPulse: runPulse,
    resetVeil,
    clearVeil,
    destroy() {
      cancelRunningAnimation();
      stopObserver();
      dpiCanvas.destroy();
      wrapper.remove();
      if (activePulseHandle === handle) {
        activePulseHandle = null;
      }
    },
  };

  activePulseHandle = handle;
  return handle;
}
