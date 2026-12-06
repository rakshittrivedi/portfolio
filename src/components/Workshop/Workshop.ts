import { STATION_ARRIVAL_EVENT, type StationArrivalDetail } from '../HUD/HUD';
import { loadStory } from '../../lib/content';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { pushCamera } from './camera';
import { mountHotspots, type HotspotsHandle } from './hotspots';
import { mountWorkshopPanel, type WorkshopPanelHandle } from './Panel';
import { mountPlaques, type PlaquesHandle } from './plaques';
import './workshop.css';

const SVG_NS = 'http://www.w3.org/2000/svg';
export const WORKSHOP_FALLBACK_NARRATION = 'The room smells of solder and unfinished sentences.';

/**
 * Extracts the Act II workshop narration line verbatim from content/story.md.
 */
export function parseAct2NarrationLine(markdown: string): string {
  const bullet = /^- Act II arrival:\s*"([^"]+)"/m.exec(markdown)?.[1]?.trim();
  if (bullet) {
    return bullet;
  }
  const tableRow = /^\|\s*II\.\s*The Workshop\s*\|[^|]+\|\s*(.+?)\s*\|$/m.exec(markdown)?.[1];
  if (tableRow) {
    return tableRow.replace(/\s*\(flourish[^)]*\)\s*$/i, '').trim();
  }
  return WORKSHOP_FALLBACK_NARRATION;
}

function createSvgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

function createRoomBlueprintSvg(): SVGSVGElement {
  const svg = createSvgElement('svg', {
    class: 'workshop__blueprint',
    viewBox: '0 0 1600 900',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });

  // Architectural perspective lines suggesting walls, ceiling beam, upper shelf, and work bench.
  svg.append(
    // Overhead tungsten fixture cone hint
    createSvgElement('path', {
      d: 'M 760 0 L 840 0 L 824 54 L 776 54 Z',
      fill: 'rgba(255, 207, 46, 0.18)',
      stroke: 'rgba(255, 255, 255, 0.25)',
      'stroke-width': '1.5',
    }),
    // Room wall corner verticals & ceiling molding
    createSvgElement('path', {
      d: 'M 140 0 L 140 620 M 1460 0 L 1460 620 M 0 90 L 140 120 L 1460 120 L 1600 90',
      fill: 'none',
      stroke: 'rgba(255, 255, 255, 0.14)',
      'stroke-width': '1.5',
    }),
    // Upper display shelf & bracket silhouettes (Mentaify / Prashikshan plaques mount above this line)
    createSvgElement('path', {
      d: 'M 420 265 L 1180 265 L 1180 278 L 420 278 Z M 480 278 L 480 308 M 1120 278 L 1120 308',
      fill: 'rgba(255, 255, 255, 0.08)',
      stroke: 'rgba(255, 255, 255, 0.28)',
      'stroke-width': '1.5',
    }),
    // Pegboard / wiring hints behind workbench
    createSvgElement('path', {
      d: 'M 220 350 L 1380 350 L 1380 580 L 220 580 Z',
      fill: 'rgba(255, 255, 255, 0.02)',
      stroke: 'rgba(255, 255, 255, 0.12)',
      'stroke-width': '1.2',
      'stroke-dasharray': '6 6',
    }),
    // Main workbench surface + front apron
    createSvgElement('path', {
      d: 'M 90 620 L 1510 620 L 1560 676 L 40 676 Z',
      fill: 'rgba(255, 255, 255, 0.06)',
      stroke: 'rgba(255, 255, 255, 0.3)',
      'stroke-width': '1.8',
    }),
    createSvgElement('path', {
      d: 'M 60 676 L 1540 676 L 1540 900 L 60 900 Z',
      fill: 'rgba(10, 7, 6, 0.72)',
      stroke: 'rgba(255, 255, 255, 0.14)',
      'stroke-width': '1.5',
    }),
  );

  return svg;
}

function createGrainOverlaySvg(): SVGSVGElement {
  const svg = createSvgElement('svg', {
    class: 'workshop__grain',
    'aria-hidden': 'true',
  });

  const defs = createSvgElement('defs', {});
  const filter = createSvgElement('filter', {
    id: 'workshop-grain-filter',
    x: '0%',
    y: '0%',
    width: '100%',
    height: '100%',
  });

  filter.append(
    createSvgElement('feTurbulence', {
      type: 'fractalNoise',
      baseFrequency: '0.65',
      numOctaves: '3',
      stitchTiles: 'stitch',
    }),
    createSvgElement('feColorMatrix', {
      type: 'matrix',
      values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0',
    }),
  );

  defs.appendChild(filter);
  svg.append(
    defs,
    createSvgElement('rect', {
      width: '100%',
      height: '100%',
      filter: 'url(#workshop-grain-filter)',
    }),
  );

  return svg;
}

export function isHotspotActivationKey(key: string): boolean {
  return key === 'Enter' || key === ' ';
}

export function createWorkshopHudDetail(
  name: string,
  nextName: string | null = 'The Workshop',
): StationArrivalDetail {
  return {
    stationIndex: -1,
    name,
    nextName,
  };
}

function dispatchHudStation(name: string, nextName: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(
    new CustomEvent(STATION_ARRIVAL_EVENT, {
      detail: createWorkshopHudDetail(name, nextName),
    }),
  );
}

export interface WorkshopHandle {
  section: HTMLElement;
  room: HTMLElement;
  shelfZone: HTMLElement;
  plaques: PlaquesHandle;
  hotspotsZone: HTMLElement;
  hotspots: HotspotsHandle;
  panel: WorkshopPanelHandle;
  narrationEl: HTMLParagraphElement;
  destroy: () => void;
}

/**
 * Mounts the Act II Workshop room shell, procedural SVG blueprint lines,
 * design.md § 11.3 grain overlay, and ScrollTrigger entry narration.
 */
export function mountWorkshop(container: HTMLElement): WorkshopHandle {
  const section = document.createElement('section');
  section.id = 'act-2';
  section.className = 'workshop';
  section.dataset.scene = 'act2';
  section.setAttribute('aria-label', 'Act II — The Workshop');

  const room = document.createElement('div');
  room.className = 'workshop__room';

  const blueprint = createRoomBlueprintSvg();

  const shelfZone = document.createElement('div');
  shelfZone.className = 'workshop__shelf-zone';
  const plaques = mountPlaques(shelfZone);

  const hotspotsZone = document.createElement('div');
  hotspotsZone.className = 'workshop__hotspots-zone';
  const hotspots = mountHotspots(hotspotsZone);

  room.append(blueprint, shelfZone, hotspotsZone);

  const grain = createGrainOverlaySvg();

  const narrationEl = document.createElement('p');
  narrationEl.className = 'workshop__narration';
  narrationEl.textContent = WORKSHOP_FALLBACK_NARRATION;

  section.append(room, grain, narrationEl);

  const panel = mountWorkshopPanel(section, {
    roomEl: room,
    onClose: () => {
      dispatchHudStation('The Workshop', 'Everywhere');
    },
  });

  const cleanups: Array<() => void> = [];
  const activateHotspot = (hotspotEl: HTMLElement): void => {
    const hotspotId = hotspotEl.dataset.hotspotId ?? '';
    const hotspotName = hotspotEl.dataset.hotspotName ?? 'Project';
    panel.element.dataset.hotspotId = hotspotId;
    panel.setPlaceholder(hotspotName);
    panel.titleEl.textContent = hotspotName;
    pushCamera(hotspotEl, room);
  };

  for (const hotspotEl of hotspots.elements) {
    const onClick = (): void => {
      activateHotspot(hotspotEl);
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (isHotspotActivationKey(event.key)) {
        event.preventDefault();
        activateHotspot(hotspotEl);
      }
    };
    hotspotEl.addEventListener('click', onClick);
    hotspotEl.addEventListener('keydown', onKeyDown);
    cleanups.push(() => {
      hotspotEl.removeEventListener('click', onClick);
      hotspotEl.removeEventListener('keydown', onKeyDown);
    });
  }

  const handleCameraArrivedHud = (event: Event): void => {
    const customEvent = event as CustomEvent<{ hotspotName?: string }>;
    const name = customEvent.detail?.hotspotName;
    if (name) {
      dispatchHudStation(name, 'The Workshop');
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('cameraArrived', handleCameraArrivedHud);
    cleanups.push(() => {
      window.removeEventListener('cameraArrived', handleCameraArrivedHud);
    });
  }

  container.appendChild(section);

  let active = true;
  void loadStory()
    .then((markdown) => {
      if (active) {
        narrationEl.textContent = parseAct2NarrationLine(markdown);
      }
    })
    .catch(() => {
      // Retain verbatim fallback line if markdown fetch is unavailable.
    });

  let entryTrigger: ScrollTrigger | null = null;
  if (prefersReducedMotion()) {
    gsap.set(narrationEl, { opacity: 1 });
  } else {
    entryTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        gsap.to(narrationEl, {
          opacity: 1,
          duration: 0.6,
          ease: 'expo.out',
        });
      },
    });
  }

  return {
    section,
    room,
    shelfZone,
    plaques,
    hotspotsZone,
    hotspots,
    panel,
    narrationEl,
    destroy() {
      active = false;
      entryTrigger?.kill();
      for (const cleanup of cleanups) {
        cleanup();
      }
      panel.destroy();
      hotspots.destroy();
      plaques.destroy();
      gsap.killTweensOf(narrationEl);
      gsap.killTweensOf(room);
      section.remove();
    },
  };
}
