import { onMotionPreferenceChange, prefersReducedMotion } from './reduced-motion';
import { DEPTH_COEFFICIENTS } from './tokens';

export interface DepthLayer {
  el: HTMLElement | HTMLCanvasElement;
  depthX: number;
  depthY: number;
}

const MAX_DISPLACEMENT_PX = 24;
const LERP_FACTOR = 0.08;
const SETTLE_THRESHOLD = 0.001;
const MAX_TILT_DEG = 25;

/**
 * Computes pixel displacement for a layer given normalized input (-1..1) and depth.
 * `--depth-near` (0.22) maps to ±24 px; deeper layers scale proportionally.
 */
export function computeLayerOffset(normalized: number, depth: number): number {
  const clamped = Math.max(-1, Math.min(1, normalized));
  const ratio = DEPTH_COEFFICIENTS.near > 0 ? depth / DEPTH_COEFFICIENTS.near : 0;
  return clamped * MAX_DISPLACEMENT_PX * ratio;
}

function resetLayers(layers: DepthLayer[]): void {
  for (const layer of layers) {
    layer.el.style.transform = 'translate3d(0px, 0px, 0)';
  }
}

interface ParallaxDriver {
  setTarget: (nx: number, ny: number) => void;
  destroy: () => void;
}

function createParallaxDriver(layers: DepthLayer[]): ParallaxDriver {
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let rafId = 0;
  let destroyed = false;

  const applyTransforms = (): void => {
    for (const layer of layers) {
      const dx = computeLayerOffset(currentX, layer.depthX);
      const dy = computeLayerOffset(currentY, layer.depthY);
      layer.el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    }
  };

  const tick = (): void => {
    rafId = 0;
    if (destroyed || prefersReducedMotion()) {
      resetLayers(layers);
      return;
    }

    currentX += (targetX - currentX) * LERP_FACTOR;
    currentY += (targetY - currentY) * LERP_FACTOR;
    applyTransforms();

    if (
      Math.abs(targetX - currentX) > SETTLE_THRESHOLD ||
      Math.abs(targetY - currentY) > SETTLE_THRESHOLD
    ) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const schedule = (): void => {
    if (!destroyed && rafId === 0 && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(tick);
    }
  };

  const unsubscribeMotion = onMotionPreferenceChange((reduced) => {
    if (reduced) {
      if (rafId !== 0 && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      targetX = 0;
      targetY = 0;
      currentX = 0;
      currentY = 0;
      resetLayers(layers);
    }
  });

  return {
    setTarget(nx: number, ny: number) {
      if (destroyed || prefersReducedMotion()) {
        return;
      }
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
      schedule();
    },
    destroy() {
      destroyed = true;
      if (rafId !== 0 && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      unsubscribeMotion();
      resetLayers(layers);
    },
  };
}

/**
 * Enables smooth mouse/pointer parallax on desktop viewports.
 */
export function initMouseParallax(layers: DepthLayer[]): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion() || layers.length === 0) {
    return () => {};
  }

  const driver = createParallaxDriver(layers);

  const onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') {
      return;
    }
    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;
    const nx = (event.clientX / width) * 2 - 1;
    const ny = (event.clientY / height) * 2 - 1;
    driver.setTarget(nx, ny);
  };

  const onPointerLeave = (): void => {
    driver.setTarget(0, 0);
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('mouseleave', onPointerLeave, { passive: true });

  return () => {
    window.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('mouseleave', onPointerLeave);
    driver.destroy();
  };
}

/**
 * Enables gyroscope tilt parallax via DeviceOrientation events.
 */
export function initTiltParallax(layers: DepthLayer[]): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion() || layers.length === 0) {
    return () => {};
  }

  const driver = createParallaxDriver(layers);
  let baseBeta: number | null = null;
  let baseGamma: number | null = null;

  const onOrientation = (event: DeviceOrientationEvent): void => {
    if (event.gamma === null || event.beta === null) {
      return;
    }
    if (baseBeta === null || baseGamma === null) {
      baseBeta = event.beta;
      baseGamma = event.gamma;
    }
    const nx = (event.gamma - baseGamma) / MAX_TILT_DEG;
    const ny = (event.beta - baseBeta) / MAX_TILT_DEG;
    driver.setTarget(nx, ny);
  };

  window.addEventListener('deviceorientation', onOrientation, { passive: true });

  return () => {
    window.removeEventListener('deviceorientation', onOrientation);
    driver.destroy();
  };
}

/**
 * Enables touch-drag parallax fallback for devices without DeviceOrientation.
 */
export function initDragParallax(layers: DepthLayer[]): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion() || layers.length === 0) {
    return () => {};
  }

  const driver = createParallaxDriver(layers);
  let startX: number | null = null;
  let startY: number | null = null;

  const onTouchStart = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    startX = touch.clientX;
    startY = touch.clientY;
  };

  const onTouchMove = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (!touch || startX === null || startY === null) {
      return;
    }
    const maxSpanX = (window.innerWidth || 390) * 0.4;
    const maxSpanY = (window.innerHeight || 844) * 0.4;
    const nx = (touch.clientX - startX) / maxSpanX;
    const ny = (touch.clientY - startY) / maxSpanY;
    driver.setTarget(nx, ny);
  };

  const onTouchEnd = (): void => {
    startX = null;
    startY = null;
    driver.setTarget(0, 0);
  };

  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
  window.addEventListener('touchcancel', onTouchEnd, { passive: true });

  return () => {
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('touchcancel', onTouchEnd);
    driver.destroy();
  };
}
