import chromeJson from '../../../content/chrome.json';
import { isR1Enabled } from '../../lib/revision';
import { mountSoundToggle } from '../Sound/Sound';
import './hud.css';

export const HUD_PLACEHOLDER = '── ';
export const STATION_ARRIVAL_EVENT = 'stationArrival';
export const NAVIGATOR_OPEN_EVENT = 'navigatorOpen';

const KM_PER_VIEWPORT = 12.5;
const MAX_DISPLAY_KMH = 160;
const R1_TOTAL_ROUTE_KM = 40.0;

export interface StationArrivalDetail {
  stationIndex: number;
  name: string;
  nextName: string | null;
}

export interface R1TelemetryState {
  activeIndex: number;
  currentName: string;
  nextName: string | null;
  km: number;
  progress: number;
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
 * Computes R1 real scroll-driven station telemetry without dashes or placeholder wording.
 */
export function resolveR1Telemetry(
  scrollY: number,
  docHeight: number,
  viewportHeight: number,
  stations: ReadonlyArray<{ name: string; scrollProgress: number }> = chromeJson.stations,
): R1TelemetryState {
  const maxScroll = Math.max(1, docHeight - Math.max(320, viewportHeight));
  const progress = Math.max(0, Math.min(1, scrollY / maxScroll));
  const km = Number((progress * R1_TOTAL_ROUTE_KM).toFixed(1));

  let activeIndex = 0;
  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    if (st && progress >= st.scrollProgress) {
      activeIndex = i;
    }
  }

  const currentStation = stations[activeIndex];
  const nextStation = stations[activeIndex + 1];

  return {
    activeIndex,
    currentName: currentStation?.name ?? 'Udaipur Platform',
    nextName: nextStation?.name ?? null,
    km,
    progress,
  };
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
  actionsSlot?: HTMLElement;
  setStation: (name: string, nextName: string | null) => void;
  destroy: () => void;
}

export interface JourneySectionDef {
  id: string;
  code: string;
  label: string;
}

export const R1_JOURNEY_SECTIONS: readonly JourneySectionDef[] = [
  { id: 'prologue', code: '01', label: 'Home Base' },
  { id: 'act-1', code: '02', label: 'Ride' },
  { id: 'act-2', code: '03', label: 'Workshop' },
  { id: 'control-room', code: '04', label: 'Control Cabin' },
  { id: 'concourse', code: '05', label: 'Concourse' },
  { id: 'moments', code: '06', label: 'Gallery' },
  { id: 'epilogue', code: '07', label: 'Departure' },
];

export function resolveActiveSectionIndex(
  sections: readonly JourneySectionDef[] = R1_JOURNEY_SECTIONS,
  viewportHeight: number = typeof window !== 'undefined' ? window.innerHeight || 720 : 720,
): number {
  if (typeof document === 'undefined') {
    return 0;
  }
  const threshold = viewportHeight * 0.42;
  let activeIdx = 0;
  for (let i = 0; i < sections.length; i++) {
    const def = sections[i];
    if (!def) continue;
    const el = document.getElementById(def.id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.top <= threshold) {
      activeIdx = i;
    }
  }
  return activeIdx;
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

function mountR1Hud(container: HTMLElement): HudHandle {
  const chrome = document.createElement('header');
  chrome.className = 'r1-chrome';
  chrome.setAttribute('aria-label', 'Route telemetry bar');

  const brand = document.createElement('div');
  brand.className = 'r1-chrome__brand';
  const mark = document.createElement('span');
  mark.className = 'r1-chrome__mark';
  mark.textContent = 'RT';
  const brandLabel = document.createElement('span');
  brandLabel.className = 'r1-chrome__brand-label';
  brandLabel.textContent = chromeJson.hud.trainLabel;
  brand.append(mark, brandLabel);

  const bar = document.createElement('div');
  bar.className = 'r1-chrome__bar';

  const statusWrap = document.createElement('div');
  statusWrap.className = 'r1-chrome__status';
  const dot = document.createElement('span');
  dot.className = 'r1-chrome__dot';
  dot.setAttribute('aria-hidden', 'true');

  const stationEl = document.createElement('span');
  stationEl.className = 'r1-chrome__station';

  const sepNext = document.createElement('span');
  sepNext.className = 'r1-chrome__sep r1-chrome__sep--next';
  sepNext.setAttribute('aria-hidden', 'true');
  sepNext.textContent = '→';

  const nextEl = document.createElement('span');
  nextEl.className = 'r1-chrome__next';
  statusWrap.append(dot, stationEl, sepNext, nextEl);

  const counters = document.createElement('div');
  counters.className = 'r1-chrome__counters';
  const kmEl = document.createElement('span');
  const kmhEl = document.createElement('span');
  counters.append(kmEl, kmhEl);

  const actions = document.createElement('div');
  actions.className = 'r1-chrome__actions';

  const soundHandle = mountSoundToggle(actions);

  const navBtn = document.createElement('button');
  navBtn.type = 'button';
  navBtn.className = 'r1-chrome__btn r1-chrome__btn--nav';
  navBtn.setAttribute('aria-label', chromeJson.hud.navigatorAria);
  navBtn.setAttribute('title', chromeJson.hud.navigatorAria);
  navBtn.appendChild(createCompassSvg());

  const nextSectionBtn = document.createElement('button');
  nextSectionBtn.type = 'button';
  nextSectionBtn.className = 'r1-chrome__btn r1-chrome__btn--next';
  nextSectionBtn.setAttribute('aria-label', 'Jump to Ride');
  nextSectionBtn.textContent = 'Ride ↓';

  actions.append(navBtn, nextSectionBtn);
  bar.append(statusWrap, counters, actions);
  chrome.append(brand, bar);

  // Bottom horizontal 7-stop station progress rail synced to real DOM sections
  const rail = document.createElement('nav');
  rail.className = 'r1-rail';
  rail.setAttribute('aria-label', 'Route stations');

  const track = document.createElement('div');
  track.className = 'r1-rail__track';

  const line = document.createElement('div');
  line.className = 'r1-rail__line';
  const fill = document.createElement('div');
  fill.className = 'r1-rail__fill';
  line.appendChild(fill);
  track.appendChild(line);

  const stopEls = R1_JOURNEY_SECTIONS.map((st, idx) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'r1-rail__stop';
    item.dataset.stationIndex = String(idx);
    item.dataset.targetId = st.id;
    item.setAttribute('aria-label', `Jump to ${st.label}`);

    const node = document.createElement('span');
    node.className = 'r1-rail__node';
    node.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.className = 'r1-rail__label';
    label.textContent = st.label;

    item.append(node, label);
    item.addEventListener('click', () => {
      const target = document.getElementById(st.id);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    track.appendChild(item);
    return item;
  });

  rail.appendChild(track);
  container.append(chrome, rail);

  let manualOverride: { name: string; nextName: string | null } | null = null;
  let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
  let lastTimestamp = typeof performance !== 'undefined' ? performance.now() : 0;
  let smoothedKmh = 0;
  let rafId: number | null = null;
  let currentTargetId = R1_JOURNEY_SECTIONS[1]?.id ?? 'act-1';

  const renderState = (km: number, kmh: number): void => {
    const docHeight =
      typeof document !== 'undefined' ? document.documentElement.scrollHeight : 1000;
    const viewportH = typeof window !== 'undefined' ? window.innerHeight || 720 : 720;
    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const resolved = resolveR1Telemetry(scrollY, docHeight, viewportH);
    const activeSecIdx = resolveActiveSectionIndex(R1_JOURNEY_SECTIONS, viewportH);
    const activeSec = R1_JOURNEY_SECTIONS[activeSecIdx] ?? R1_JOURNEY_SECTIONS[0]!;
    const nextSec = R1_JOURNEY_SECTIONS[activeSecIdx + 1] ?? null;

    const activeName = manualOverride?.name ?? activeSec.label;
    const nextName = manualOverride !== null ? manualOverride.nextName : (nextSec?.label ?? null);

    if (stationEl.textContent !== activeName) {
      stationEl.textContent = activeName;
    }

    const nextDisplay = nextName ?? '';
    nextEl.textContent = nextDisplay;
    sepNext.style.display = nextDisplay ? '' : 'none';
    nextEl.style.display = nextDisplay ? '' : 'none';

    if (nextSec) {
      currentTargetId = nextSec.id;
      const btnText = `${nextSec.label} ↓`;
      if (nextSectionBtn.textContent !== btnText) {
        nextSectionBtn.textContent = btnText;
        nextSectionBtn.setAttribute('aria-label', `Jump to ${nextSec.label}`);
      }
    } else {
      currentTargetId = R1_JOURNEY_SECTIONS[0]?.id ?? 'prologue';
      if (nextSectionBtn.textContent !== 'Top ↑') {
        nextSectionBtn.textContent = 'Top ↑';
        nextSectionBtn.setAttribute('aria-label', 'Jump back to Home Base');
      }
    }

    const kmText = `${formatKmValue(km)} ${chromeJson.hud.stationNames.kmUnit}`;
    if (kmEl.textContent !== kmText) {
      kmEl.textContent = kmText;
    }
    const kmhText = `${formatKmhValue(kmh)} ${chromeJson.hud.stationNames.speedUnit}`;
    if (kmhEl.textContent !== kmhText) {
      kmhEl.textContent = kmhText;
    }

    fill.style.width = `${(resolved.progress * 100).toFixed(1)}%`;
    for (let i = 0; i < stopEls.length; i++) {
      const stop = stopEls[i];
      if (!stop) continue;
      const isActive = i === activeSecIdx;
      stop.dataset.active = String(isActive);
      stop.dataset.passed = String(i < activeSecIdx);
      if (isActive) {
        stop.setAttribute('aria-current', 'step');
      } else {
        stop.removeAttribute('aria-current');
      }
    }
  };

  const setStation = (name: string, nextName: string | null): void => {
    manualOverride = { name, nextName };
    renderState(
      resolveR1Telemetry(
        window.scrollY,
        document.documentElement.scrollHeight,
        window.innerHeight || 720,
      ).km,
      smoothedKmh,
    );
  };

  const handleStationArrival = (event: Event): void => {
    const detail = (event as CustomEvent<StationArrivalDetail>).detail;
    if (detail) {
      setStation(detail.name, detail.nextName);
    }
  };

  const handleNavClick = (): void => {
    window.dispatchEvent(new CustomEvent(NAVIGATOR_OPEN_EVENT));
  };

  const handleNextClick = (): void => {
    const targetEl = document.getElementById(currentTargetId);
    targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const tick = (now: number): void => {
    rafId = null;
    const scrollY = window.scrollY;
    const viewportH = window.innerHeight || 720;
    const docHeight = document.documentElement.scrollHeight;
    const dtMs = Math.max(1, now - lastTimestamp);
    const deltaY = scrollY - lastScrollY;

    if (Math.abs(deltaY) > 2) {
      manualOverride = null;
    }

    const resolved = resolveR1Telemetry(scrollY, docHeight, viewportH);
    const instantKmh = computeSpeedKmh(deltaY, dtMs);
    smoothedKmh = deltaY === 0 ? smoothedKmh * 0.72 : smoothedKmh * 0.55 + instantKmh * 0.45;
    const settled = deltaY === 0 && smoothedKmh < 0.8;

    renderState(resolved.km, settled ? 0 : smoothedKmh);

    lastScrollY = scrollY;
    lastTimestamp = now;
    if (!settled) {
      rafId = requestAnimationFrame(tick);
    }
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
  nextSectionBtn.addEventListener('click', handleNextClick);
  renderState(0, 0);

  return {
    element: chrome,
    navigatorButton: navBtn,
    actionsSlot: brand,
    setStation,
    destroy() {
      soundHandle?.destroy();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener(STATION_ARRIVAL_EVENT, handleStationArrival);
      window.removeEventListener('scroll', scheduleTick);
      navBtn.removeEventListener('click', handleNavClick);
      nextSectionBtn.removeEventListener('click', handleNextClick);
      chrome.remove();
      rail.remove();
    },
  };
}

/**
 * Mounts the Signal Express HUD (M4 card by default; slim R1 telemetry rail when VITE_REV=r1).
 */
export function mountHUD(container: HTMLElement): HudHandle {
  if (isR1Enabled()) {
    return mountR1Hud(container);
  }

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
