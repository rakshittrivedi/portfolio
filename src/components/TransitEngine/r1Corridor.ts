import { prefersReducedMotion } from '../../lib/reduced-motion';
import type { R1WebGLCorridorHandle } from './r1Transit3d';
import './r1Corridor.css';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const STATION_ACCENTS: readonly Rgb[] = [
  { r: 240, g: 196, b: 138 }, // Udaipur Platform warm sodium gold (#f0c48a)
  { r: 255, g: 138, b: 150 }, // Moonlit Viaduct rose twilight (#ff8a96)
  { r: 95, g: 230, b: 255 }, // The Workshop cool cyan dusk (#5fe6ff)
  { r: 45, g: 198, b: 83 }, // Control Cabin emerald lantern (#2dc653)
];

const STATION_ACCENTS_HEX = [0xf0c48a, 0xff8a96, 0x5fe6ff, 0x2dc653] as const;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateAccent(progress: number): Rgb {
  const scaled = Math.max(0, Math.min(1, progress)) * (STATION_ACCENTS.length - 1);
  const idx = Math.min(STATION_ACCENTS.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const from = STATION_ACCENTS[idx]!;
  const to = STATION_ACCENTS[idx + 1]!;
  return {
    r: Math.round(lerp(from.r, to.r, localT)),
    g: Math.round(lerp(from.g, to.g, localT)),
    b: Math.round(lerp(from.b, to.b, localT)),
  };
}

export interface R1CorridorHandle {
  element: HTMLElement;
  setProgress: (progress: number) => void;
  showStationPlate: (name: string, accentIndex: number) => void;
  destroy: () => void;
}

/**
 * Mounts the R1 first-person night-train perspective canvas corridor:
 * converging rails, OHE catenary gantries, sodium platform lamps, horizon architecture,
 * velocity camera sway, and station light accents.
 */
export function mountR1Corridor(container: HTMLElement): R1CorridorHandle {
  const wrapper = document.createElement('div');
  wrapper.className = 'transit-layer r1-corridor';
  wrapper.setAttribute('aria-hidden', 'true');

  const canvas = document.createElement('canvas');
  canvas.className = 'r1-corridor__canvas';

  const scrim = document.createElement('div');
  scrim.className = 'r1-corridor__scrim';

  const plate = document.createElement('div');
  plate.className = 'r1-corridor__plate';
  plate.dataset.visible = 'false';

  const pip = document.createElement('span');
  pip.className = 'r1-corridor__plate-pip';
  const plateLabel = document.createElement('span');
  plate.append(pip, plateLabel);

  wrapper.append(canvas, scrim, plate);
  container.appendChild(wrapper);

  const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  let width = container.clientWidth || 1280;
  let height = container.clientHeight || 720;
  let currentProgress = 0;
  let lastProgress = 0;
  let stationPulse = 0;
  let plateTimer: number | null = null;
  let destroyed = false;

  const resize = (): void => {
    width = container.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280);
    height = container.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720);
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    draw(currentProgress);
  };

  const draw = (progress: number): void => {
    if (!ctx || destroyed) {
      return;
    }

    const reduced = prefersReducedMotion();
    const w = width;
    const h = height;
    const accent = interpolateAccent(progress);
    const accentCss = `${accent.r}, ${accent.g}, ${accent.b}`;
    const velocity = reduced ? 0 : Math.min(1, Math.abs(progress - lastProgress) * 45);
    const swayX = reduced ? 0 : Math.sin(progress * Math.PI * 14) * (4 + velocity * 8);
    const swayY = reduced ? 0 : Math.cos(progress * Math.PI * 10) * (2 + velocity * 3);

    // Horizon vanishing point shifted right of editorial left column
    const vx = w * (w >= 768 ? 0.6 : 0.5) + swayX;
    const vy = h * 0.53 + swayY;

    // 1. Deep obsidian sky + atmospheric horizon bloom
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#050609');
    skyGrad.addColorStop(0.48, '#0b0f18');
    skyGrad.addColorStop(0.56, `rgba(${accentCss}, ${0.15 + stationPulse * 0.14})`);
    skyGrad.addColorStop(0.7, '#090b10');
    skyGrad.addColorStop(1, '#040507');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Volumetric moon/sodium radial haze behind vanishing point
    const bloomRadius = Math.max(w, h) * (0.42 + stationPulse * 0.18);
    const bloom = ctx.createRadialGradient(vx, vy, 8, vx, vy, bloomRadius);
    bloom.addColorStop(0, `rgba(${accentCss}, ${0.34 + stationPulse * 0.25})`);
    bloom.addColorStop(0.45, `rgba(${accentCss}, 0.1)`);
    bloom.addColorStop(1, 'rgba(7, 8, 11, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle night stars above horizon
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 197 + 31) % 997) / 997;
      const sy = ((i * 131 + 17) % 480) / 1000;
      const alpha = 0.18 + (i % 5) * 0.08;
      ctx.fillStyle = `rgba(244, 239, 230, ${alpha})`;
      ctx.fillRect(sx * w, sy * h, i % 4 === 0 ? 1.6 : 1, i % 4 === 0 ? 1.6 : 1);
    }

    // 3. Horizon silhouettes grounded in Indian railway geography
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, vy);
    const segments = 24;
    for (let i = 0; i <= segments; i++) {
      const x = (i / segments) * w;
      const phase = i * 0.6 + progress * 2.6;
      const ridge = Math.sin(phase) * 16 + Math.cos(phase * 2.3) * 8 + (i % 6 === 2 ? -24 : 0); // subtle chhatri / dome rises
      ctx.lineTo(x, vy - 18 - Math.abs(ridge));
    }
    ctx.lineTo(w, vy + 4);
    ctx.lineTo(0, vy + 4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(7, 9, 13, 0.92)';
    ctx.fill();
    ctx.strokeStyle = `rgba(${accentCss}, 0.18)`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Moonlit Viaduct arches during mid ride (0.28..0.64)
    if (progress > 0.22 && progress < 0.68) {
      const archOpacity = Math.sin(((progress - 0.22) / 0.46) * Math.PI) * 0.42;
      ctx.strokeStyle = `rgba(${accentCss}, ${archOpacity.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      const count = 9;
      for (let i = 0; i < count; i++) {
        const ax = (i / count) * w + ((progress * -220) % (w / count));
        const span = w / count;
        ctx.beginPath();
        ctx.arc(ax + span * 0.5, vy + 6, span * 0.34, Math.PI, 0);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 4. Perspective railway bed, sleepers & converging steel rails
    const leftEdgeX = vx - w * 0.42;
    const rightEdgeX = vx + w * 0.42;
    ctx.fillStyle = 'rgba(9, 11, 16, 0.96)';
    ctx.beginPath();
    ctx.moveTo(vx - 16, vy);
    ctx.lineTo(vx + 16, vy);
    ctx.lineTo(rightEdgeX, h);
    ctx.lineTo(leftEdgeX, h);
    ctx.closePath();
    ctx.fill();

    // Receding sleepers & OHE gantries in true 1/z perspective
    const travel = reduced ? 0.35 : (progress * 18) % 1;
    const slices = 16;
    for (let i = slices; i >= 1; i--) {
      const rawZ = (i - travel) / slices;
      if (rawZ <= 0.03 || rawZ > 1) continue;
      // Nonlinear depth projection for acceleration feel near camera
      const depth = Math.pow(rawZ, 1.85);
      const y = lerp(vy, h * 1.02, depth);
      const halfSpan = lerp(8, w * 0.28, depth);

      // Sleepers
      ctx.strokeStyle = `rgba(180, 172, 160, ${(0.06 + depth * 0.22).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, depth * 4.5);
      ctx.beginPath();
      ctx.moveTo(vx - halfSpan * 1.22, y);
      ctx.lineTo(vx + halfSpan * 1.22, y);
      ctx.stroke();

      // Overhead OHE catenary portals & platform sodium lamp cones (every 2nd slice)
      if (i % 2 === 0) {
        const mastH = lerp(24, h * 0.85, depth);
        const topY = vy - mastH * 0.56;
        const leftMastX = vx - halfSpan * 1.48;
        const rightMastX = vx + halfSpan * 1.48;

        // Mast silhouettes + overhead cantilever arm
        ctx.strokeStyle = `rgba(210, 206, 198, ${(0.07 + depth * 0.34).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, depth * 3.2);
        ctx.beginPath();
        ctx.moveTo(leftMastX, y + 6);
        ctx.lineTo(leftMastX, topY);
        ctx.lineTo(vx - halfSpan * 0.45, topY + mastH * 0.06);
        ctx.moveTo(rightMastX, y + 6);
        ctx.lineTo(rightMastX, topY);
        ctx.lineTo(vx + halfSpan * 0.45, topY + mastH * 0.06);
        ctx.stroke();

        // Volumetric passing sodium / signal lamp cones on platform side
        if (i % 4 === 0 && rightMastX < w + 60) {
          const lampX = rightMastX - halfSpan * 0.14;
          const lampY = topY + mastH * 0.12;
          const lampGlow = ctx.createRadialGradient(
            lampX,
            lampY,
            1,
            lampX,
            lampY,
            Math.max(16, depth * 120),
          );
          lampGlow.addColorStop(0, `rgba(${accentCss}, ${(0.45 * depth).toFixed(3)})`);
          lampGlow.addColorStop(0.5, `rgba(${accentCss}, ${(0.12 * depth).toFixed(3)})`);
          lampGlow.addColorStop(1, 'rgba(7, 8, 11, 0)');
          ctx.fillStyle = lampGlow;
          ctx.beginPath();
          ctx.arc(lampX, lampY, Math.max(16, depth * 120), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Converging gleaming steel rails
    const drawRail = (endOffset: number): void => {
      const railGrad = ctx.createLinearGradient(vx, vy, vx + endOffset, h);
      railGrad.addColorStop(0, `rgba(${accentCss}, 0.2)`);
      railGrad.addColorStop(0.55, `rgba(235, 228, 215, 0.55)`);
      railGrad.addColorStop(1, `rgba(${accentCss}, 0.85)`);

      ctx.strokeStyle = railGrad;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(vx + endOffset * 0.015, vy);
      ctx.lineTo(vx + endOffset, h);
      ctx.stroke();
    };
    drawRail(-w * 0.19);
    drawRail(w * 0.19);

    // 5. Overhead traction catenary wires converging toward vanishing point
    ctx.strokeStyle = `rgba(${accentCss}, 0.22)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(vx - 10, vy - 18);
    ctx.lineTo(vx - w * 0.24, 0);
    ctx.moveTo(vx + 10, vy - 18);
    ctx.lineTo(vx + w * 0.24, 0);
    ctx.stroke();

    // 6. Floating mist/ember specks sweeping outwards
    if (!reduced) {
      for (let i = 0; i < 18; i++) {
        const seed = (i * 0.137 + progress * 3.4) % 1;
        const angle = (i % 2 === 0 ? -1 : 1) * (0.28 + (i % 7) * 0.08);
        const px = vx + Math.cos(angle) * seed * w * 0.65;
        const py = vy + Math.sin(angle * 0.5) * seed * h * 0.35;
        ctx.fillStyle = `rgba(${accentCss}, ${(0.45 * (1 - seed)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.2 + seed * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      resize();
    });
    observer.observe(container);
  }
  resize();

  let webglHandle: R1WebGLCorridorHandle | null = null;
  if (!prefersReducedMotion()) {
    void import('./r1Transit3d')
      .then(({ mountR1WebGLCorridor }) => mountR1WebGLCorridor(wrapper))
      .then((handle) => {
        if (!handle || destroyed) {
          handle?.destroy();
          return;
        }
        webglHandle = handle;
        webglHandle.setProgress(currentProgress);
      })
      .catch(() => {
        // Retain Canvas 2D perspective fallback gracefully if WebGL fails.
      });
  }

  const setProgress = (progress: number): void => {
    lastProgress = currentProgress;
    currentProgress = Math.max(0, Math.min(1, progress));
    stationPulse = Math.max(0, stationPulse * 0.9);
    webglHandle?.setProgress(currentProgress);
    if (!webglHandle) {
      draw(currentProgress);
    }
  };

  const showStationPlate = (name: string, accentIndex: number): void => {
    const clampedIdx = Math.max(0, Math.min(STATION_ACCENTS.length - 1, accentIndex));
    const accent = STATION_ACCENTS[clampedIdx]!;
    plate.style.setProperty('--station-accent', `rgb(${accent.r}, ${accent.g}, ${accent.b})`);
    plateLabel.textContent = name;
    plate.dataset.visible = 'true';
    stationPulse = 1;
    webglHandle?.setStationPulse(STATION_ACCENTS_HEX[clampedIdx] ?? 0xf0c48a, 1);
    if (!webglHandle) {
      draw(currentProgress);
    }

    if (plateTimer !== null) {
      window.clearTimeout(plateTimer);
    }
    plateTimer = window.setTimeout(() => {
      plate.dataset.visible = 'false';
      stationPulse = 0;
      if (!webglHandle) {
        draw(currentProgress);
      }
    }, 2400);
  };

  return {
    element: wrapper,
    setProgress,
    showStationPlate,
    destroy() {
      destroyed = true;
      if (plateTimer !== null) {
        window.clearTimeout(plateTimer);
      }
      webglHandle?.destroy();
      observer?.disconnect();
      wrapper.remove();
    },
  };
}
