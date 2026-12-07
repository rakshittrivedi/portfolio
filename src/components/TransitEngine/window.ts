import { gsap } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import './window.css';

export const WINDOW_REFLECTION_RANGE_PX = 3;

const passengerAssets = import.meta.glob<string>('../../../assets/generated/act1-passenger.webp', {
  eager: true,
  import: 'default',
});

/**
 * Computes subtle vertical glass-reflection shift (`-3px`..`+3px`) across scroll progress `0..1`.
 */
export function computeReflectionOffsetY(progress: number, reducedMotion: boolean): number {
  if (reducedMotion) {
    return 0;
  }
  const clamped = Math.max(0, Math.min(1, progress));
  return Number(((clamped * 2 - 1) * WINDOW_REFLECTION_RANGE_PX).toFixed(2));
}

export interface WindowReflectionHandle {
  element: HTMLElement;
  setProgress: (progress: number) => void;
  destroy: () => void;
}

/**
 * Mounts the Layer 8 pointer-events-none coach glass window reflection, bezel, and
 * subtle foreground passenger reflection looking out over the night tracks.
 */
export function mountWindowReflection(
  container: HTMLElement,
  scrollTriggerTarget?: HTMLElement,
): WindowReflectionHandle {
  const overlay = document.createElement('div');
  overlay.className = 'transit-layer transit-window';
  overlay.setAttribute('aria-hidden', 'true');

  const passengerSrc = Object.values(passengerAssets)[0];
  if (passengerSrc) {
    const refWrap = document.createElement('div');
    refWrap.className = 'transit-window__passenger';
    const img = document.createElement('img');
    img.src = passengerSrc;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    refWrap.appendChild(img);
    overlay.appendChild(refWrap);
  }

  container.appendChild(overlay);

  const setProgress = (progress: number): void => {
    const offsetY = computeReflectionOffsetY(progress, prefersReducedMotion());
    overlay.style.setProperty('--window-reflect-y', `${offsetY}px`);
  };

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

  setProgress(0);

  return {
    element: overlay,
    setProgress,
    destroy() {
      scrubTween?.scrollTrigger?.kill();
      scrubTween?.kill();
      overlay.remove();
    },
  };
}
