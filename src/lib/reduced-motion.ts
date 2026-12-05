const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function getMotionMediaQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY);
}

/**
 * Returns true when the user has enabled prefers-reduced-motion: reduce.
 */
export function prefersReducedMotion(): boolean {
  return getMotionMediaQuery()?.matches ?? false;
}

/**
 * Subscribes to changes in prefers-reduced-motion and returns an unsubscribe callback.
 */
export function onMotionPreferenceChange(cb: (reduced: boolean) => void): () => void {
  const mql = getMotionMediaQuery();
  if (!mql) {
    return () => {};
  }

  const handler = (event: MediaQueryListEvent): void => {
    cb(event.matches);
  };

  mql.addEventListener('change', handler);
  return () => {
    mql.removeEventListener('change', handler);
  };
}

/**
 * Collapses animation durations to 1 ms when reduced motion is active.
 */
export function safeDuration(ms: number): number {
  return prefersReducedMotion() ? 1 : ms;
}
