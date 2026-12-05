import { createDPICanvas, pauseOffScreen } from '../../lib/canvas';
import { onMotionPreferenceChange, prefersReducedMotion } from '../../lib/reduced-motion';

export const DESKTOP_PARTICLE_COUNT = 60;
export const MOBILE_PARTICLE_COUNT = 20;
export const MOBILE_BREAKPOINT_PX = 768;

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

/**
 * Returns target particle count based on viewport width and reduced-motion preference.
 */
export function getParticleCount(viewportWidth: number, reducedMotion: boolean): number {
  if (reducedMotion) {
    return 0;
  }
  return viewportWidth < MOBILE_BREAKPOINT_PX ? MOBILE_PARTICLE_COUNT : DESKTOP_PARTICLE_COUNT;
}

/**
 * Generates initial particles distributed across width x height.
 */
export function createParticles(count: number, width: number, height: number): Particle[] {
  const result: Particle[] = [];
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  for (let i = 0; i < count; i++) {
    result.push({
      x: Math.random() * safeW,
      y: Math.random() * safeH,
      // Night-train drift: gentle leftward stream with slight downward rain/dust fall.
      vx: -(24 + Math.random() * 44),
      vy: 8 + Math.random() * 20,
      radius: 1 + Math.random(),
      alpha: 0.2 + Math.random() * 0.45,
    });
  }
  return result;
}

/**
 * Advances particle positions by dtSec seconds and wraps particles at canvas edges.
 */
export function stepParticles(
  particles: Particle[],
  width: number,
  height: number,
  dtSec: number,
): void {
  if (width <= 0 || height <= 0 || dtSec <= 0) {
    return;
  }

  for (const p of particles) {
    p.x += p.vx * dtSec;
    p.y += p.vy * dtSec;

    if (p.x < 0) {
      p.x = (p.x % width) + width;
    } else if (p.x >= width) {
      p.x = p.x % width;
    }

    if (p.y < 0) {
      p.y = (p.y % height) + height;
    } else if (p.y >= height) {
      p.y = p.y % height;
    }
  }
}

export interface ParticlesHandle {
  element: HTMLElement;
  canvas: HTMLCanvasElement;
  getCount: () => number;
  destroy: () => void;
}

/**
 * Mounts Layer 6 dust/rain particle canvas above silhouettes, pausing when off-screen
 * and disabling particles under prefers-reduced-motion.
 */
export function mountParticlesLayer(container: HTMLElement): ParticlesHandle {
  const wrapper = document.createElement('div');
  wrapper.className = 'transit-layer transit-particles';
  wrapper.style.position = 'absolute';
  wrapper.style.inset = '0';
  wrapper.style.zIndex = '6';
  wrapper.style.pointerEvents = 'none';
  wrapper.setAttribute('aria-hidden', 'true');
  container.appendChild(wrapper);

  const dpiCanvas = createDPICanvas(wrapper);
  let particles: Particle[] = [];
  let paused = false;
  let rafId: number | null = null;
  let lastTs = 0;

  const rebuildParticles = (): void => {
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : MOBILE_BREAKPOINT_PX;
    const targetCount = getParticleCount(viewportW, prefersReducedMotion());
    const width = wrapper.clientWidth || viewportW;
    const height =
      wrapper.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720);
    particles = createParticles(targetCount, width, height);
  };

  const renderParticles = (): void => {
    const width = wrapper.clientWidth;
    const height = wrapper.clientHeight;
    if (width <= 0 || height <= 0) {
      return;
    }

    dpiCanvas.ctx.clearRect(0, 0, width, height);
    if (particles.length === 0) {
      return;
    }

    for (const p of particles) {
      dpiCanvas.ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha.toFixed(3)})`;
      dpiCanvas.ctx.beginPath();
      dpiCanvas.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      dpiCanvas.ctx.fill();
    }
  };

  const stopLoop = (): void => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const tick = (now: number): void => {
    if (paused || particles.length === 0) {
      rafId = null;
      return;
    }

    const dtSec = lastTs > 0 ? Math.min(0.1, (now - lastTs) / 1000) : 1 / 60;
    lastTs = now;
    stepParticles(particles, wrapper.clientWidth, wrapper.clientHeight, dtSec);
    renderParticles();
    rafId = requestAnimationFrame(tick);
  };

  const startLoop = (): void => {
    if (paused || particles.length === 0 || rafId !== null) {
      return;
    }
    lastTs = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const stopObserver = pauseOffScreen(
    dpiCanvas.canvas,
    () => {
      paused = true;
      stopLoop();
    },
    () => {
      paused = false;
      startLoop();
    },
  );

  const stopMotionListener = onMotionPreferenceChange((reduced) => {
    if (reduced) {
      stopLoop();
      particles = [];
      dpiCanvas.ctx.clearRect(0, 0, wrapper.clientWidth, wrapper.clientHeight);
    } else {
      rebuildParticles();
      startLoop();
    }
  });

  const handleResize = (): void => {
    const prevCount = particles.length;
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : MOBILE_BREAKPOINT_PX;
    const nextCount = getParticleCount(viewportW, prefersReducedMotion());
    if (prevCount !== nextCount) {
      rebuildParticles();
      renderParticles();
      if (nextCount > 0) {
        startLoop();
      } else {
        stopLoop();
      }
    }
  };

  window.addEventListener('resize', handleResize);
  rebuildParticles();
  startLoop();

  return {
    element: wrapper,
    canvas: dpiCanvas.canvas,
    getCount: () => particles.length,
    destroy() {
      stopLoop();
      window.removeEventListener('resize', handleResize);
      stopMotionListener();
      stopObserver();
      dpiCanvas.destroy();
      wrapper.remove();
    },
  };
}
