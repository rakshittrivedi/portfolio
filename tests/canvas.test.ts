import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDPICanvas, pauseOffScreen } from '../src/lib/canvas';

describe('M1-T05 canvas utilities', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates a DPI-scaled canvas and updates transform on resize', () => {
    const setTransform = vi.fn();
    const remove = vi.fn();
    const canvasStub = {
      width: 0,
      height: 0,
      style: {} as Record<string, string>,
      getContext: vi.fn(() => ({ setTransform })),
      remove,
    };

    const appendChild = vi.fn();
    let containerWidth = 800;
    let containerHeight = 600;
    const containerStub = {
      get clientWidth() {
        return containerWidth;
      },
      get clientHeight() {
        return containerHeight;
      },
      getBoundingClientRect: () => ({ width: containerWidth, height: containerHeight }),
      appendChild,
    } as unknown as HTMLElement;

    let resizeCb: (() => void) | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();
    class ResizeObserverMock {
      constructor(cb: () => void) {
        resizeCb = cb;
      }
      observe = observe;
      disconnect = disconnect;
    }

    vi.stubGlobal('document', { createElement: vi.fn(() => canvasStub) });
    vi.stubGlobal('window', { devicePixelRatio: 2 });
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);

    const handle = createDPICanvas(containerStub);
    expect(appendChild).toHaveBeenCalledWith(canvasStub);
    expect(observe).toHaveBeenCalledWith(containerStub);
    expect(canvasStub.width).toBe(1600);
    expect(canvasStub.height).toBe(1200);
    expect(canvasStub.style.width).toBe('800px');
    expect(canvasStub.style.height).toBe('600px');
    expect(setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);

    containerWidth = 400;
    containerHeight = 300;
    resizeCb?.();
    expect(canvasStub.width).toBe(800);
    expect(canvasStub.height).toBe(600);

    handle.destroy();
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('pauses and resumes only when intersection state transitions', () => {
    const canvas = {} as HTMLCanvasElement;
    let ioCb: ((entries: Array<{ target: object; isIntersecting: boolean }>) => void) | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();

    class IntersectionObserverMock {
      constructor(cb: (entries: Array<{ target: object; isIntersecting: boolean }>) => void) {
        ioCb = cb;
      }
      observe = observe;
      disconnect = disconnect;
    }

    vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);

    const onPause = vi.fn();
    const onResume = vi.fn();
    const stop = pauseOffScreen(canvas, onPause, onResume);

    expect(observe).toHaveBeenCalledWith(canvas);

    ioCb?.([{ target: canvas, isIntersecting: true }]);
    ioCb?.([{ target: canvas, isIntersecting: true }]);
    expect(onResume).toHaveBeenCalledTimes(1);
    expect(onPause).not.toHaveBeenCalled();

    ioCb?.([{ target: canvas, isIntersecting: false }]);
    expect(onPause).toHaveBeenCalledTimes(1);

    stop();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
