import './hud.css';

export const HUD_PLACEHOLDER = '── ';
export const STATION_ARRIVAL_EVENT = 'stationArrival';
export const NAVIGATOR_OPEN_EVENT = 'navigatorOpen';

const KM_PER_VIEWPORT = 12.5;
const MAX_DISPLAY_KMH = 160;

export interface StationArrivalDetail {
  stationIndex: number;
  name: string;
  nextName: string | null;
}

/**
 * Converts vertical scroll position (px) into route distance (km).
 */
export function computeRouteKm(scrollY: number, viewportHeight: number): number {
  const safeScroll = Math.max(0, scrollY);
  const safeVh = Math.max(320, viewportHeight);
  return Number(((safeScroll / safeVh) * KM_PER_VIEWPORT).toFixed(1));
}

/**
 * Converts instantaneous scroll velocity (deltaPx over dtMs) into display km/h.
 */
export function computeSpeedKmh(deltaScrollPx: number, dtMs: number): number {
  if (dtMs <= 0) {
    return 0;
  }
  const pxPerSecond = Math.abs(deltaScrollPx) / (dtMs / 1000);
  const scaled = (pxPerSecond / 1200) * 110;
  return Math.round(Math.min(MAX_DISPLAY_KMH, scaled));
}

/**
 * Formats telemetry numeric counter strings with fixed precision.
 */
export function formatKmValue(km: number): string {
  return km.toFixed(1).padStart(5, '0');
}

export function formatKmhValue(kmh: number): string {
  return String(Math.max(0, Math.round(kmh))).padStart(3, '0');
}

export interface HudHandle {
  element: HTMLElement;
  navigatorButton: HTMLButtonElement;
  setStation: (name: string, nextName: string | null) => void;
  destroy: () => void;
}

function createFieldElement(
  labelText: string,
  initialValue: string,
): { field: HTMLElement; valueEl: HTMLSpanElement } {
  const field = document.createElement('div');
  field.className = 'signal-hud__field';

  const label = document.createElement('span');
  label.className = 'signal-hud__label';
  label.textContent = labelText;

  const valueEl = document.createElement('span');
  valueEl.className = 'signal-hud__value';
  valueEl.textContent = initialValue;

  field.append(label, valueEl);
  return { field, valueEl };
}

function createCompassSvg(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'signal-hud__nav-icon');

  const circle = document.createElementNS(ns, 'circle');
  circle.setAttribute('cx', '12');
  circle.setAttribute('cy', '12');
  circle.setAttribute('r', '9');

  const needle = document.createElementNS(ns, 'polygon');
  needle.setAttribute('points', '15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5');

  svg.append(circle, needle);
  return svg;
}

/**
 * Mounts the fixed top-right Signal Express LED HUD overlay.
 */
export function mountHUD(container: HTMLElement): HudHandle {
  const aside = document.createElement('aside');
  aside.className = 'signal-hud';
  aside.setAttribute('aria-label', 'Route telemetry indicator');

  const dot = document.createElement('span');
  dot.className = 'signal-hud__status-dot';
  dot.setAttribute('aria-hidden', 'true');

  const grid = document.createElement('div');
  grid.className = 'signal-hud__grid';

  const nowField = createFieldElement('NOW', HUD_PLACEHOLDER);
  const nextField = createFieldElement('NEXT', HUD_PLACEHOLDER);
  const kmField = createFieldElement('KM', HUD_PLACEHOLDER);
  const kmhField = createFieldElement('KM/H', HUD_PLACEHOLDER);

  const disclaimer = document.createElement('p');
  disclaimer.className = 'signal-hud__disclaimer';
  disclaimer.textContent = 'illustrative data';

  grid.append(nowField.field, nextField.field, kmField.field, kmhField.field, disclaimer);

  const navBtn = document.createElement('button');
  navBtn.type = 'button';
  navBtn.className = 'signal-hud__nav-btn';
  navBtn.setAttribute('aria-label', 'Open route navigator');
  navBtn.setAttribute('title', 'Open route navigator');
  navBtn.appendChild(createCompassSvg());

  aside.append(dot, grid, navBtn);
  container.appendChild(aside);

  let telemetryActivated = false;
  let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
  let lastTimestamp = typeof performance !== 'undefined' ? performance.now() : 0;
  let smoothedKmh = 0;
  let rafId: number | null = null;

  const setStation = (name: string, nextName: string | null): void => {
    telemetryActivated = true;
    nowField.valueEl.textContent = name || HUD_PLACEHOLDER;
    nextField.valueEl.textContent = nextName ?? HUD_PLACEHOLDER;
  };

  const handleStationArrival = (event: Event): void => {
    const customEvent = event as CustomEvent<StationArrivalDetail>;
    const detail = customEvent.detail;
    if (!detail) {
      return;
    }
    setStation(detail.name, detail.nextName);
  };

  const handleNavClick = (): void => {
    window.dispatchEvent(new CustomEvent(NAVIGATOR_OPEN_EVENT));
  };

  const tick = (now: number): void => {
    rafId = null;
    const scrollY = window.scrollY;
    const viewportH = window.innerHeight || 720;
    const dtMs = Math.max(1, now - lastTimestamp);
    const deltaY = scrollY - lastScrollY;

    if (scrollY > 0) {
      telemetryActivated = true;
    }

    if (telemetryActivated) {
      const nextKm = formatKmValue(computeRouteKm(scrollY, viewportH));
      if (kmField.valueEl.textContent !== nextKm) {
        kmField.valueEl.textContent = nextKm;
      }

      const instantKmh = computeSpeedKmh(deltaY, dtMs);
      smoothedKmh = deltaY === 0 ? smoothedKmh * 0.72 : smoothedKmh * 0.55 + instantKmh * 0.45;
      const settled = deltaY === 0 && smoothedKmh < 0.8;
      const nextKmh = formatKmhValue(settled ? 0 : smoothedKmh);
      if (kmhField.valueEl.textContent !== nextKmh) {
        kmhField.valueEl.textContent = nextKmh;
      }

      lastScrollY = scrollY;
      lastTimestamp = now;

      if (!settled) {
        rafId = requestAnimationFrame(tick);
      }
      return;
    }

    lastScrollY = scrollY;
    lastTimestamp = now;
  };

  const scheduleTick = (): void => {
    if (rafId === null) {
      lastTimestamp = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  window.addEventListener(STATION_ARRIVAL_EVENT, handleStationArrival);
  window.addEventListener('scroll', scheduleTick, { passive: true });
  navBtn.addEventListener('click', handleNavClick);
  scheduleTick();

  return {
    element: aside,
    navigatorButton: navBtn,
    setStation,
    destroy() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener(STATION_ARRIVAL_EVENT, handleStationArrival);
      window.removeEventListener('scroll', scheduleTick);
      navBtn.removeEventListener('click', handleNavClick);
      aside.remove();
    },
  };
}
