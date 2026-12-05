export interface DPICanvasHandle {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  resize: () => void;
  destroy: () => void;
}

const MAX_DEVICE_PIXEL_RATIO = 2;

/**
 * Creates a 2D canvas mounted inside `container`, scaled for devicePixelRatio
 * (capped at 2x to keep high-DPI mobile frame times within the 60 fps budget),
 * and keeps dimensions synced via ResizeObserver.
 */
export function createDPICanvas(container: HTMLElement): DPICanvasHandle {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context');
  }

  const resize = (): void => {
    const rect = container.getBoundingClientRect();
    const width = Math.max(0, Math.round(container.clientWidth || rect.width));
    const height = Math.max(0, Math.round(container.clientHeight || rect.height));
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const dpr = Math.min(Math.max(1, rawDpr), MAX_DEVICE_PIXEL_RATIO);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    // Reset transform on each resize so scaling never compounds.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  container.appendChild(canvas);
  resize();

  let observer: ResizeObserver | null = null;
  let windowResizeBound = false;

  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      resize();
    });
    observer.observe(container);
  } else if (typeof window !== 'undefined') {
    window.addEventListener('resize', resize);
    windowResizeBound = true;
  }

  const destroy = (): void => {
    observer?.disconnect();
    if (windowResizeBound && typeof window !== 'undefined') {
      window.removeEventListener('resize', resize);
    }
    canvas.remove();
  };

  return { canvas, ctx, resize, destroy };
}

/**
 * Observes `canvas` visibility and invokes `onPause` / `onResume` on
 * intersection state changes to avoid burning GPU/CPU cycles off-screen.
 */
export function pauseOffScreen(
  canvas: HTMLCanvasElement,
  onPause: () => void,
  onResume: () => void,
): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    onResume();
    return () => {};
  }

  let currentlyVisible: boolean | null = null;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.target !== canvas) {
          continue;
        }
        if (entry.isIntersecting === currentlyVisible) {
          continue;
        }
        currentlyVisible = entry.isIntersecting;
        if (entry.isIntersecting) {
          onResume();
        } else {
          onPause();
        }
      }
    },
    { threshold: 0 },
  );

  observer.observe(canvas);
  return () => {
    observer.disconnect();
  };
}
