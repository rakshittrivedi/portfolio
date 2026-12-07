import { STATION_ARRIVAL_EVENT, type StationArrivalDetail } from '../HUD/HUD';
import { loadStory } from '../../lib/content';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { isR1Enabled } from '../../lib/revision';
import { pushCamera } from './camera';
import { mountHotspots, type HotspotId, type HotspotsHandle } from './hotspots';
import { mountWorkshopPanel, type WorkshopPanelHandle } from './Panel';
import { renderEEGPanel } from './panels/EEGPanel';
import { renderGeoAIPanel } from './panels/GeoAIPanel';
import { renderLendIQPanel } from './panels/LendIQPanel';
import { renderNeuroSpeakPanel, type ProjectPanelSlots } from './panels/NeuroSpeakPanel';
import { renderStockPanel } from './panels/StockPanel';
import { renderUrbanIQPanel } from './panels/UrbanIQPanel';
import { mountPlaques, type PlaquesHandle } from './plaques';
import './workshop.css';

const PANEL_RENDERERS: Record<HotspotId, (slots: ProjectPanelSlots) => () => void> = {
  neurospeak: renderNeuroSpeakPanel,
  'eeg-rl': renderEEGPanel,
  stock: renderStockPanel,
  lendiq: renderLendIQPanel,
  urbaniq: renderUrbanIQPanel,
  geoai: renderGeoAIPanel,
};

const SVG_NS = 'http://www.w3.org/2000/svg';
export const WORKSHOP_FALLBACK_NARRATION = 'The room smells of solder and unfinished sentences.';

const workshopMakerAssets = import.meta.glob<string>(
  '../../../assets/generated/workshop-maker.webp',
  {
    eager: true,
    import: 'default',
  },
);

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

function createR1PaintedRoomSvg(): SVGSVGElement {
  const svg = createSvgElement('svg', {
    class: 'workshop__blueprint workshop__painted-room',
    viewBox: '0 0 1600 900',
    preserveAspectRatio: 'xMidYMid slice',
    'aria-hidden': 'true',
  });

  const defs = createSvgElement('defs', {});

  const wallGrad = createSvgElement('linearGradient', {
    id: 'r1-ws-wall',
    x1: '0%',
    y1: '0%',
    x2: '0%',
    y2: '100%',
  });
  wallGrad.append(
    createSvgElement('stop', { offset: '0%', 'stop-color': '#08090d' }),
    createSvgElement('stop', { offset: '55%', 'stop-color': '#11131a' }),
    createSvgElement('stop', { offset: '100%', 'stop-color': '#090a0e' }),
  );

  const pendantCone = createSvgElement('radialGradient', {
    id: 'r1-ws-cone',
    cx: '50%',
    cy: '8%',
    r: '68%',
  });
  pendantCone.append(
    createSvgElement('stop', { offset: '0%', 'stop-color': '#f4c788', 'stop-opacity': '0.32' }),
    createSvgElement('stop', { offset: '38%', 'stop-color': '#d9954c', 'stop-opacity': '0.12' }),
    createSvgElement('stop', { offset: '75%', 'stop-color': '#0b0d12', 'stop-opacity': '0.02' }),
    createSvgElement('stop', { offset: '100%', 'stop-color': '#07080b', 'stop-opacity': '0' }),
  );

  const benchWood = createSvgElement('linearGradient', {
    id: 'r1-ws-bench',
    x1: '0%',
    y1: '0%',
    x2: '0%',
    y2: '100%',
  });
  benchWood.append(
    createSvgElement('stop', { offset: '0%', 'stop-color': '#2b211a' }),
    createSvgElement('stop', { offset: '45%', 'stop-color': '#1d1612' }),
    createSvgElement('stop', { offset: '100%', 'stop-color': '#120e0c' }),
  );

  const benchEdge = createSvgElement('linearGradient', {
    id: 'r1-ws-edge',
    x1: '0%',
    y1: '0%',
    x2: '0%',
    y2: '100%',
  });
  benchEdge.append(
    createSvgElement('stop', { offset: '0%', 'stop-color': '#493728' }),
    createSvgElement('stop', { offset: '100%', 'stop-color': '#17110d' }),
  );

  const moonShaft = createSvgElement('linearGradient', {
    id: 'r1-ws-moonshaft',
    x1: '0%',
    y1: '0%',
    x2: '30%',
    y2: '100%',
  });
  moonShaft.append(
    createSvgElement('stop', { offset: '0%', 'stop-color': '#5fe6ff', 'stop-opacity': '0.13' }),
    createSvgElement('stop', { offset: '60%', 'stop-color': '#5fe6ff', 'stop-opacity': '0.03' }),
    createSvgElement('stop', { offset: '100%', 'stop-color': '#07080b', 'stop-opacity': '0' }),
  );

  defs.append(wallGrad, pendantCone, benchWood, benchEdge, moonShaft);

  svg.append(
    defs,
    // Background studio walls
    createSvgElement('rect', { width: '1600', height: '900', fill: 'url(#r1-ws-wall)' }),
    // Industrial recessed wall masonry bays
    createSvgElement('rect', {
      x: '155',
      y: '110',
      width: '320',
      height: '205',
      rx: '4',
      fill: 'rgba(255, 255, 255, 0.015)',
      stroke: 'rgba(240, 196, 138, 0.06)',
    }),
    createSvgElement('rect', {
      x: '1125',
      y: '110',
      width: '320',
      height: '205',
      rx: '4',
      fill: 'rgba(255, 255, 255, 0.015)',
      stroke: 'rgba(240, 196, 138, 0.06)',
    }),
    // Upper-left moonlit clerestory skylight window + diagonal cool shaft (clears top HUD bar)
    createSvgElement('rect', {
      x: '175',
      y: '116',
      width: '210',
      height: '58',
      rx: '3',
      fill: 'rgba(95, 230, 255, 0.08)',
      stroke: 'rgba(95, 230, 255, 0.25)',
      'stroke-width': '1.2',
    }),
    createSvgElement('polygon', {
      points: '175,174 385,174 520,606 110,606',
      fill: 'url(#r1-ws-moonshaft)',
    }),
    // Atmospheric pendant lamp glow pouring down across shelf and bench
    createSvgElement('rect', { width: '1600', height: '900', fill: 'url(#r1-ws-cone)' }),
    // Volumetric central lamp cone beam
    createSvgElement('polygon', {
      class: 'workshop__lamp-cone',
      points: '748,64 852,64 1280,686 320,686',
      fill: 'rgba(240, 196, 138, 0.045)',
    }),
    // Soft side wall perspective planes
    createSvgElement('path', {
      d: 'M 0 0 L 135 90 L 135 615 L 0 700 Z',
      fill: 'rgba(5, 6, 9, 0.52)',
      stroke: 'rgba(240, 196, 138, 0.08)',
      'stroke-width': '1',
    }),
    createSvgElement('path', {
      d: 'M 1600 0 L 1465 90 L 1465 615 L 1600 700 Z',
      fill: 'rgba(5, 6, 9, 0.52)',
      stroke: 'rgba(240, 196, 138, 0.08)',
      'stroke-width': '1',
    }),
    // Ceiling cord + warm brass pendant shade
    createSvgElement('path', {
      d: 'M 800 0 L 800 44 M 748 64 L 774 42 L 826 42 L 852 64 Z',
      fill: '#231c15',
      stroke: 'rgba(240, 196, 138, 0.58)',
      'stroke-width': '1.5',
    }),
    createSvgElement('ellipse', {
      cx: '800',
      cy: '65',
      rx: '46',
      ry: '7',
      fill: 'rgba(255, 226, 176, 0.72)',
    }),
    // Solid timber shelf + cast brackets (beneath enamel plaques)
    createSvgElement('rect', {
      x: '380',
      y: '274',
      width: '840',
      height: '16',
      rx: '2',
      fill: 'url(#r1-ws-edge)',
      stroke: 'rgba(240, 196, 138, 0.34)',
      'stroke-width': '1',
    }),
    createSvgElement('path', {
      d: 'M 455 290 L 455 322 M 455 304 L 478 290 M 1145 290 L 1145 322 M 1145 304 L 1122 290',
      stroke: 'rgba(240, 196, 138, 0.3)',
      'stroke-width': '2',
      fill: 'none',
    }),
    // Acoustic dark tool wall panel behind instruments + pegboard copper wire spool & caliper silhouettes
    createSvgElement('rect', {
      x: '190',
      y: '335',
      width: '1220',
      height: '250',
      rx: '6',
      fill: 'rgba(13, 16, 22, 0.72)',
      stroke: 'rgba(240, 196, 138, 0.16)',
      'stroke-width': '1',
    }),
    // Blueprint drafting datum crosshairs & precision scale ticks
    createSvgElement('path', {
      d: 'M 206 352 L 222 352 M 214 344 L 214 360 M 1378 352 L 1394 352 M 1386 344 L 1386 360 M 540 582 L 540 572 M 800 582 L 800 568 M 1060 582 L 1060 572',
      fill: 'none',
      stroke: 'rgba(240, 196, 138, 0.26)',
      'stroke-width': '1',
    }),
    createSvgElement('circle', {
      cx: '235',
      cy: '390',
      r: '16',
      fill: 'none',
      stroke: 'rgba(240, 196, 138, 0.25)',
      'stroke-width': '3',
    }),
    createSvgElement('path', {
      d: 'M 1365 365 L 1365 425 M 1365 375 L 1382 375 M 1365 396 L 1388 396',
      stroke: 'rgba(240, 196, 138, 0.28)',
      'stroke-width': '1.6',
      fill: 'none',
    }),
    // Decorative tool wires & bench notebook silhouettes
    createSvgElement('path', {
      d: 'M 250 365 Q 310 420 355 390 M 1260 370 Q 1315 430 1370 385',
      fill: 'none',
      stroke: 'rgba(95, 230, 255, 0.2)',
      'stroke-width': '1.4',
    }),
    // Timber studio workbench top bevel + front apron
    createSvgElement('polygon', {
      points: '105,606 1495,606 1575,686 25,686',
      fill: 'url(#r1-ws-bench)',
      stroke: 'rgba(240, 196, 138, 0.36)',
      'stroke-width': '1.5',
    }),
    createSvgElement('rect', {
      x: '25',
      y: '686',
      width: '1550',
      height: '22',
      fill: 'url(#r1-ws-edge)',
    }),
    createSvgElement('rect', {
      x: '45',
      y: '708',
      width: '1510',
      height: '192',
      fill: '#080707',
    }),
    // Subtle bench props: coiled wire & desk lamp bounce highlight
    createSvgElement('ellipse', {
      cx: '800',
      cy: '646',
      rx: '520',
      ry: '34',
      fill: 'rgba(240, 196, 138, 0.08)',
    }),
    // Small tactile waveform engraving in corner ("the tingle")
    createSvgElement('path', {
      class: 'workshop__tingle-wave',
      pathLength: '100',
      d: 'M 1220 564 L 1254 564 L 1264 553 L 1273 576 L 1284 548 L 1295 570 L 1304 564 L 1350 564',
      fill: 'none',
      stroke: 'rgba(240, 196, 138, 0.48)',
      'stroke-width': '1.6',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  );

  return svg;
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
  const r1 = isR1Enabled();
  const section = document.createElement('section');
  section.id = 'act-2';
  section.className = 'workshop';
  section.dataset.scene = 'act2';
  section.setAttribute('aria-label', 'Act II — The Workshop');

  const room = document.createElement('div');
  room.className = 'workshop__room';

  const blueprint = r1 ? createR1PaintedRoomSvg() : createRoomBlueprintSvg();

  const shelfZone = document.createElement('div');
  shelfZone.className = 'workshop__shelf-zone';
  const plaques = mountPlaques(shelfZone);

  const hotspotsZone = document.createElement('div');
  hotspotsZone.className = 'workshop__hotspots-zone';
  const hotspots = mountHotspots(hotspotsZone);

  room.append(blueprint, shelfZone, hotspotsZone);

  const makerSrc = Object.values(workshopMakerAssets)[0];
  let makerWrap: HTMLDivElement | null = null;
  if (makerSrc) {
    makerWrap = document.createElement('div');
    makerWrap.className = 'workshop__maker';
    makerWrap.setAttribute('aria-hidden', 'true');
    const makerImg = document.createElement('img');
    makerImg.src = makerSrc;
    makerImg.alt = '';
    makerImg.loading = 'lazy';
    makerImg.decoding = 'async';
    makerWrap.appendChild(makerImg);
    room.appendChild(makerWrap);
  }

  const grain = createGrainOverlaySvg();

  const narrationEl = document.createElement('p');
  narrationEl.className = 'workshop__narration';
  narrationEl.textContent = WORKSHOP_FALLBACK_NARRATION;

  if (r1) {
    const motifBadge = document.createElement('p');
    motifBadge.className = 'workshop__motif';
    motifBadge.textContent = '03 · THE TINGLE AT THE BACK OF THE NECK';
    room.appendChild(motifBadge);
  }

  section.append(room, grain, narrationEl);

  let cleanupActivePanel: (() => void) | null = null;
  const panel = mountWorkshopPanel(section, {
    roomEl: room,
    onClose: () => {
      cleanupActivePanel?.();
      cleanupActivePanel = null;
      dispatchHudStation('The Workshop', r1 ? 'Control Cabin' : 'Everywhere');
    },
  });

  const cleanups: Array<() => void> = [];
  const activateHotspot = (hotspotEl: HTMLElement): void => {
    const hotspotId = (hotspotEl.dataset.hotspotId ?? '') as HotspotId;
    const hotspotName = hotspotEl.dataset.hotspotName ?? 'Project';
    panel.element.dataset.hotspotId = hotspotId;
    panel.titleEl.textContent = hotspotName;

    cleanupActivePanel?.();
    cleanupActivePanel = null;

    const renderer = PANEL_RENDERERS[hotspotId];
    if (renderer) {
      cleanupActivePanel = renderer({
        noticeEl: panel.noticeEl,
        diagramEl: panel.diagramEl,
        controlsEl: panel.controlsEl,
      });
    } else {
      panel.setPlaceholder(hotspotName);
    }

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
    if (makerWrap) gsap.set(makerWrap, { opacity: 0.9, y: 0 });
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
        if (makerWrap) {
          gsap.fromTo(
            makerWrap,
            { opacity: 0, y: 18 },
            { opacity: 0.9, y: 0, duration: 0.85, ease: 'expo.out' },
          );
        }
        gsap.fromTo(
          hotspots.elements,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.55, stagger: 0.06, ease: 'expo.out' },
        );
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
