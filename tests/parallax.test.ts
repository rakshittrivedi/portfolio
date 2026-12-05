import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeLayerOffset, initMouseParallax, initTiltParallax } from '../src/lib/parallax';
import { DEPTH_COEFFICIENTS } from '../src/lib/tokens';

describe('M2-T03 parallax controller', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('scales displacement to ±24px at --depth-near and proportionally less for deeper layers', () => {
    expect(computeLayerOffset(1, DEPTH_COEFFICIENTS.near)).toBeCloseTo(24, 4);
    expect(computeLayerOffset(-1, DEPTH_COEFFICIENTS.near)).toBeCloseTo(-24, 4);
    expect(computeLayerOffset(1, DEPTH_COEFFICIENTS.frame)).toBe(0);

    const mid2 = computeLayerOffset(1, DEPTH_COEFFICIENTS.mid2);
    const bg = computeLayerOffset(1, DEPTH_COEFFICIENTS.bg);
    expect(mid2).toBeLessThan(24);
    expect(bg).toBeLessThan(mid2);
  });

  it('does not attach listeners or transform layers when prefers-reduced-motion is active', () => {
    const addEventListener = vi.fn();
    vi.stubGlobal('window', {
      matchMedia: vi.fn(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
      addEventListener,
      removeEventListener: vi.fn(),
    });

    const el = { style: { transform: '' } } as unknown as HTMLElement;
    const stopMouse = initMouseParallax([{ el, depthX: 0.22, depthY: 0.22 }]);
    const stopTilt = initTiltParallax([{ el, depthX: 0.22, depthY: 0.22 }]);

    expect(addEventListener).not.toHaveBeenCalled();
    stopMouse();
    stopTilt();
  });

  it('updates layer transform via rAF on mouse movement', () => {
    const listeners = new Map<string, (e: PointerEvent) => void>();
    const rafQueue: FrameRequestCallback[] = [];

    vi.stubGlobal('window', {
      innerWidth: 1000,
      innerHeight: 800,
      matchMedia: vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
      addEventListener: vi.fn((name: string, cb: (e: PointerEvent) => void) => {
        listeners.set(name, cb);
      }),
      removeEventListener: vi.fn(),
    });

    vi.stubGlobal('document', {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });

    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const el = { style: { transform: '' } } as unknown as HTMLElement;
    const stop = initMouseParallax([
      { el, depthX: DEPTH_COEFFICIENTS.near, depthY: DEPTH_COEFFICIENTS.near },
    ]);

    listeners.get('pointermove')?.({
      pointerType: 'mouse',
      clientX: 1000,
      clientY: 400,
    } as PointerEvent);

    const frame = rafQueue.shift();
    frame?.(16);

    expect(el.style.transform).toContain('translate3d(');
    expect(el.style.transform).not.toBe('translate3d(0.00px, 0.00px, 0)');
    stop();
  });
});
