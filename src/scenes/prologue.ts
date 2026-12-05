import { mountBillboard, type BillboardHandle } from '../components/Billboard/Billboard';
import { gsap } from '../lib/gsap';
import { prefersReducedMotion, safeDuration } from '../lib/reduced-motion';
import { DURATIONS_MS } from '../lib/tokens';

export interface PrologueHandle {
  billboard: BillboardHandle;
  destroy: () => void;
}

/**
 * Initialises the Prologue scene by mounting the Home Base Billboard and
 * running its entrance transition.
 */
export function initPrologue(mainContainer: HTMLElement): PrologueHandle {
  const billboard = mountBillboard(mainContainer);

  let tween: gsap.core.Tween | null = null;
  if (!prefersReducedMotion()) {
    tween = gsap.fromTo(
      billboard.element,
      { y: 40, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: safeDuration(DURATIONS_MS.cinematic) / 1000,
        ease: 'expo.out',
        clearProps: 'transform',
      },
    );
  }

  return {
    billboard,
    destroy() {
      tween?.kill();
      billboard.destroy();
    },
  };
}
