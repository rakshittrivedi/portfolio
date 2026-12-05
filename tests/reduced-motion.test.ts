import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  onMotionPreferenceChange,
  prefersReducedMotion,
  safeDuration,
} from '../src/lib/reduced-motion';

function stubMatchMedia(initialMatches: boolean): {
  trigger: (next: boolean) => void;
  removeEventListener: ReturnType<typeof vi.fn>;
} {
  let listener: ((event: MediaQueryListEvent) => void) | undefined;
  const removeEventListener = vi.fn(() => {
    listener = undefined;
  });

  const mql = {
    matches: initialMatches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn((_type: string, cb: (event: MediaQueryListEvent) => void) => {
      listener = cb;
    }),
    removeEventListener,
  };

  vi.stubGlobal('window', {
    matchMedia: vi.fn(() => mql),
  });

  return {
    trigger(next: boolean) {
      mql.matches = next;
      listener?.({ matches: next } as MediaQueryListEvent);
    },
    removeEventListener,
  };
}

describe('M1-T04 reduced-motion utilities', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns false when window is unavailable', () => {
    expect(prefersReducedMotion()).toBe(false);
    expect(safeDuration(400)).toBe(400);
  });

  it('returns 400 when reduced motion is false', () => {
    stubMatchMedia(false);
    expect(prefersReducedMotion()).toBe(false);
    expect(safeDuration(400)).toBe(400);
  });

  it('returns 1 when reduced motion is true', () => {
    stubMatchMedia(true);
    expect(prefersReducedMotion()).toBe(true);
    expect(safeDuration(400)).toBe(1);
  });

  it('notifies subscribers on change and unsubscribes cleanly', () => {
    const { trigger, removeEventListener } = stubMatchMedia(false);
    const cb = vi.fn();
    const unsub = onMotionPreferenceChange(cb);

    trigger(true);
    expect(cb).toHaveBeenCalledWith(true);

    unsub();
    expect(removeEventListener).toHaveBeenCalledTimes(1);
  });
});
