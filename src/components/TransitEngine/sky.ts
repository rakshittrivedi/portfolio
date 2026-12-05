import { createDPICanvas, pauseOffScreen } from '../../lib/canvas';
import { gsap } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { PALETTE } from '../../lib/tokens';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const DUSK_STOPS: readonly [string, string, string] = ['#1a0533', '#c06c3a', '#f4a261'];
const NIGHT_STOPS: readonly [string, string, string] = [
  PALETTE.inkNavy,
  PALETTE.inkNavy,
  PALETTE.inkNavy,
];

export function parseHexColor(hex: string): RgbColor {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return { r, g, b };
}

export function lerpHexColor(fromHex: string, toHex: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseHexColor(fromHex);
  const b = parseHexColor(toHex);
  const r = Math.round(a.r + (b.r - a.r) * clamped);
  const g = Math.round(a.g + (b.g - a.g) * clamped);
  const bl = Math.round(a.b + (b.b - a.b) * clamped);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

/**
 * Interpolates sky gradient stops across Act I:
 *   progress = 0.0 -> dusk (#1a0533 -> #c06c3a -> #f4a261)
 *   progress >= 0.5 -> deep night (#0d1117 -> #0d1117 -> #0d1117)
 */
export function computeSkyStops(progress: number): [string, string, string] {
  const nightT = Math.max(0, Math.min(1, progress / 0.5));
  return [
    lerpHexColor(DUSK_STOPS[0], NIGHT_STOPS[0], nightT),
    lerpHexColor(DUSK_STOPS[1], NIGHT_STOPS[1], nightT),
    lerpHexColor(DUSK_STOPS[2], NIGHT_STOPS[2], nightT),
  ];
}

export interface SkyLayerHandle {
  element: HTMLElement;
  canvas: HTMLCanvasElement;
  setProgress: (progress: number) => void;
  destroy: () => void;
}

/**
 * Mounts the 100vw x 100vh Act I sky-arc canvas behind all transit layers.
 */
export function mountSkyLayer(
  container: HTMLElement,
  scrollTriggerTarget?: HTMLElement,
): SkyLayerHandle {
  const wrapper = document.createElement('div');
  wrapper.className = 'transit-layer transit-sky';
  wrapper.style.position = 'absolute';
  wrapper.style.inset = '0';
  wrapper.style.zIndex = '0';
  wrapper.style.pointerEvents = 'none';
  wrapper.setAttribute('aria-hidden', 'true');
  container.appendChild(wrapper);

  const dpiCanvas = createDPICanvas(wrapper);
  let currentProgress = 0;
  let paused = false;

  const draw = (): void => {
    if (paused) {
      return;
    }
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;
    if (width <= 0 || height <= 0) {
      return;
    }

    const [top, mid, bottom] = computeSkyStops(currentProgress);
    const grad = dpiCanvas.ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, top);
    grad.addColorStop(0.55, mid);
    grad.addColorStop(1, bottom);

    dpiCanvas.ctx.fillStyle = grad;
    dpiCanvas.ctx.fillRect(0, 0, width, height);
  };

  const setProgress = (progress: number): void => {
    currentProgress = Math.max(0, Math.min(1, progress));
    draw();
  };

  const stopObserver = pauseOffScreen(
    dpiCanvas.canvas,
    () => {
      paused = true;
    },
    () => {
      paused = false;
      draw();
    },
  );

  let scrubTween: gsap.core.Tween | null = null;
  if (scrollTriggerTarget && !prefersReducedMotion()) {
    const state = { progress: 0 };
    scrubTween = gsap.to(state, {
      progress: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: scrollTriggerTarget,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
      },
      onUpdate: () => {
        setProgress(state.progress);
      },
    });
  }

  draw();

  return {
    element: wrapper,
    canvas: dpiCanvas.canvas,
    setProgress,
    destroy() {
      scrubTween?.scrollTrigger?.kill();
      scrubTween?.kill();
      stopObserver();
      dpiCanvas.destroy();
      wrapper.remove();
    },
  };
}
