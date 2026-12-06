import './hotspot.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

export type HotspotId = 'neurospeak' | 'eeg-rl' | 'stock' | 'lendiq' | 'urbaniq' | 'geoai';

export interface HotspotDefinition {
  id: HotspotId;
  name: string;
  xPercent: number;
  yPercent: number;
  targetScale: number;
  targetXPercent: number;
  targetYPercent: number;
  paths: readonly string[];
}

export const WORKSHOP_HOTSPOTS: readonly HotspotDefinition[] = [
  {
    id: 'neurospeak',
    name: 'NeuroSpeak',
    xPercent: 19,
    yPercent: 46,
    targetScale: 1.55,
    targetXPercent: 18,
    targetYPercent: 4,
    // Oscilloscope frame + EOG waveform trace + dial dot
    paths: [
      'M3 5 H21 V17 H3 Z M5 19 H19',
      'M5 11 H8 L10 8 L12 14 L14 10 L16 11 H19',
      'M7 17 V19 M17 17 V19',
    ],
  },
  {
    id: 'eeg-rl',
    name: 'EEG-RL',
    xPercent: 50,
    yPercent: 44,
    targetScale: 1.55,
    targetXPercent: 0,
    targetYPercent: 6,
    // Simplified cranial silhouette + neural wave trace
    paths: [
      'M6 14 C5 9, 8 5, 12 5 C16 5, 19 9, 18 14 C17 17, 15 19, 12 19 C9 19, 7 17, 6 14 Z',
      'M8 12 H10 L11.5 9 L13 15 L14.5 11.5 H16',
    ],
  },
  {
    id: 'stock',
    name: 'Stock Predictor',
    xPercent: 81,
    yPercent: 46,
    targetScale: 1.55,
    targetXPercent: -18,
    targetYPercent: 4,
    // Trading terminal monitor + rising candlestick trend line
    paths: ['M3 4 H21 V16 H3 Z M9 20 H15 M12 16 V20', 'M6 13 L10 9 L13 11 L18 6 M15 6 H18 V9'],
  },
  {
    id: 'lendiq',
    name: 'LendIQ',
    xPercent: 22,
    yPercent: 71,
    targetScale: 1.55,
    targetXPercent: 16,
    targetYPercent: -12,
    // Document stack (ledger sheets)
    paths: ['M6 4 H16 L19 7 V19 H6 Z M16 4 V7 H19', 'M4 8 V21 H16 M9 11 H15 M9 14 H14'],
  },
  {
    id: 'urbaniq',
    name: 'UrbanIQ',
    xPercent: 50,
    yPercent: 73,
    targetScale: 1.55,
    targetXPercent: 0,
    targetYPercent: -14,
    // Folded city map + grid arteries + pin
    paths: ['M3 6 L9 4 L15 6 L21 4 V18 L15 20 L9 18 L3 20 Z', 'M9 4 V18 M15 6 V20 M5 11 L19 13'],
  },
  {
    id: 'geoai',
    name: 'Geo AI',
    xPercent: 78,
    yPercent: 71,
    targetScale: 1.55,
    targetXPercent: -16,
    targetYPercent: -12,
    // Cadastral land parcel boundaries + survey locator
    paths: [
      'M4 5 H20 V19 H4 Z M4 12 L13 12 L20 9 M11 5 L13 19',
      'M16 14 C16 12.6, 17.8 12.6, 17.8 14 C17.8 15.2, 16.9 16.5, 16.9 16.5 C16.9 16.5, 16 15.2, 16 14 Z',
    ],
  },
];

function createHotspotIcon(paths: readonly string[]): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'workshop-hotspot__icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.6');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  for (const d of paths) {
    const pathEl = document.createElementNS(SVG_NS, 'path');
    pathEl.setAttribute('d', d);
    svg.appendChild(pathEl);
  }

  return svg;
}

export interface HotspotsHandle {
  elements: HTMLElement[];
  destroy: () => void;
}

/**
 * Mounts the six interactive project hotspot buttons inside the Workshop room.
 */
export function mountHotspots(container: HTMLElement): HotspotsHandle {
  const elements: HTMLElement[] = WORKSHOP_HOTSPOTS.map((spot) => {
    const el = document.createElement('div');
    el.className = 'workshop-hotspot';
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', `Open ${spot.name} architecture`);
    el.dataset.hotspotId = spot.id;
    el.dataset.hotspotName = spot.name;
    el.dataset.targetScale = String(spot.targetScale);
    el.dataset.targetX = String(spot.targetXPercent);
    el.dataset.targetY = String(spot.targetYPercent);

    el.style.setProperty('--hotspot-x', `${spot.xPercent}%`);
    el.style.setProperty('--hotspot-y', `${spot.yPercent}%`);

    const label = document.createElement('span');
    label.className = 'workshop-hotspot__label';
    label.textContent = spot.name;

    el.append(createHotspotIcon(spot.paths), label);
    container.appendChild(el);
    return el;
  });

  return {
    elements,
    destroy() {
      for (const el of elements) {
        el.remove();
      }
    },
  };
}
