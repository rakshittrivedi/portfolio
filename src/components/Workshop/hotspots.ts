import { isR1Enabled } from '../../lib/revision';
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

function createR1PropSvg(id: HotspotId): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'workshop-hotspot__prop');
  svg.setAttribute('viewBox', '0 0 120 84');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');

  const add = (tag: string, attrs: Record<string, string>): void => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
    svg.appendChild(node);
  };

  if (id === 'neurospeak') {
    // Brass-bezel CRT oscilloscope rig + emerald EOG trace + rotary knobs
    add('rect', {
      x: '14',
      y: '10',
      width: '92',
      height: '60',
      rx: '7',
      fill: '#151922',
      stroke: '#f0c48a',
      'stroke-width': '1.6',
    });
    add('rect', {
      x: '22',
      y: '18',
      width: '56',
      height: '40',
      rx: '4',
      fill: '#0b1915',
      stroke: 'rgba(95, 230, 255, 0.45)',
      'stroke-width': '1',
    });
    add('path', {
      d: 'M 26 38 L 36 38 L 41 25 L 47 50 L 53 33 L 58 38 L 74 38',
      stroke: '#5fe6ff',
      'stroke-width': '2.1',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    add('circle', {
      cx: '92',
      cy: '28',
      r: '5.5',
      fill: '#222834',
      stroke: '#f0c48a',
      'stroke-width': '1.2',
    });
    add('circle', {
      cx: '92',
      cy: '46',
      r: '5.5',
      fill: '#222834',
      stroke: '#f0c48a',
      'stroke-width': '1.2',
    });
    add('rect', { x: '26', y: '70', width: '68', height: '5', rx: '2', fill: '#2c241b' });
    return svg;
  }

  if (id === 'eeg-rl') {
    // Glass cranial electrode rig + gold neural wave glow
    add('path', {
      d: 'M 38 66 L 38 56 C 28 48, 30 22, 54 18 C 78 14, 90 36, 78 54 L 74 66 Z',
      fill: 'rgba(240, 196, 138, 0.14)',
      stroke: '#f0c48a',
      'stroke-width': '1.6',
    });
    add('path', {
      d: 'M 34 32 Q 56 16 80 30 M 36 42 Q 56 32 76 42',
      stroke: '#ff8a96',
      'stroke-width': '1.3',
    });
    add('circle', { cx: '46', cy: '25', r: '2.6', fill: '#5fe6ff' });
    add('circle', { cx: '66', cy: '23', r: '2.6', fill: '#5fe6ff' });
    add('circle', { cx: '56', cy: '36', r: '2.6', fill: '#f0c48a' });
    add('rect', {
      x: '30',
      y: '66',
      width: '60',
      height: '8',
      rx: '3',
      fill: '#251e18',
      stroke: '#f0c48a',
      'stroke-width': '1.2',
    });
    return svg;
  }

  if (id === 'stock') {
    // Financial terminal monitor with warm candlestick vector chart
    add('rect', {
      x: '16',
      y: '10',
      width: '88',
      height: '54',
      rx: '5',
      fill: '#13161e',
      stroke: '#f0c48a',
      'stroke-width': '1.5',
    });
    add('rect', { x: '22', y: '16', width: '76', height: '42', rx: '2', fill: '#0b0e14' });
    add('path', {
      d: 'M 30 48 L 44 37 L 56 42 L 72 25 L 88 21',
      stroke: '#2dc653',
      'stroke-width': '2.2',
      'stroke-linecap': 'round',
    });
    add('rect', { x: '34', y: '38', width: '4', height: '12', fill: '#f0c48a' });
    add('rect', { x: '52', y: '30', width: '4', height: '15', fill: '#2dc653' });
    add('rect', { x: '70', y: '22', width: '4', height: '14', fill: '#2dc653' });
    add('path', {
      d: 'M 52 64 L 68 64 L 74 74 L 46 74 Z',
      fill: '#222630',
      stroke: 'rgba(240,196,138,0.45)',
    });
    return svg;
  }

  if (id === 'lendiq') {
    // Stacked cream financial ledgers + brass paperweight + fountain pen
    add('polygon', {
      points: '22,42 86,32 100,48 36,58',
      fill: '#d6c6a8',
      stroke: '#4f3d28',
      'stroke-width': '1.3',
    });
    add('polygon', {
      points: '18,52 84,42 98,58 32,68',
      fill: '#efe3ca',
      stroke: '#705838',
      'stroke-width': '1.4',
    });
    add('path', { d: 'M 42 52 L 80 46 M 46 58 L 76 53', stroke: '#3c2e1f', 'stroke-width': '1.3' });
    add('path', {
      d: 'M 28 24 L 66 44',
      stroke: '#f0c48a',
      'stroke-width': '3',
      'stroke-linecap': 'round',
    });
    add('circle', {
      cx: '84',
      cy: '36',
      r: '6',
      fill: '#c89b54',
      stroke: '#f4d9ad',
      'stroke-width': '1',
    });
    return svg;
  }

  if (id === 'urbaniq') {
    // Illuminated city transit table with arterial light lines
    add('polygon', {
      points: '14,48 60,24 106,48 60,72',
      fill: '#141a24',
      stroke: '#f0c48a',
      'stroke-width': '1.5',
    });
    add('path', {
      d: 'M 26 48 L 60 32 L 94 48 M 40 56 L 78 39 M 44 40 L 76 56',
      stroke: '#5fe6ff',
      'stroke-width': '1.4',
    });
    add('circle', { cx: '60', cy: '47', r: '4', fill: '#f0c48a' });
    add('circle', { cx: '45', cy: '41', r: '2.5', fill: '#ff8a96' });
    add('circle', { cx: '74', cy: '53', r: '2.5', fill: '#5fe6ff' });
    return svg;
  }

  // geoai: Backlit cadastral light box with glowing parcel mesh & locator pin
  add('rect', {
    x: '18',
    y: '16',
    width: '84',
    height: '54',
    rx: '4',
    fill: '#121a20',
    stroke: '#f0c48a',
    'stroke-width': '1.5',
  });
  add('path', {
    d: 'M 24 44 L 52 24 L 78 34 L 96 22 M 24 58 L 58 46 L 96 56 M 52 24 L 58 66',
    stroke: '#5fe6ff',
    'stroke-width': '1.3',
  });
  add('path', {
    d: 'M 75 26 C 75 20, 84 20, 84 26 C 84 32, 79.5 38, 79.5 38 C 79.5 38, 75 32, 75 26 Z',
    fill: '#f0c48a',
    stroke: '#0b0e14',
    'stroke-width': '1',
  });
  return svg;
}

export function getHotspotVisualMode(r1Enabled: boolean): 'icon' | 'r1-prop' {
  return r1Enabled ? 'r1-prop' : 'icon';
}

export interface HotspotsHandle {
  elements: HTMLElement[];
  destroy: () => void;
}

/**
 * Mounts the six interactive project hotspot buttons inside the Workshop room.
 */
export function mountHotspots(container: HTMLElement): HotspotsHandle {
  const r1 = isR1Enabled();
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

    if (r1) {
      const aura = document.createElement('span');
      aura.className = 'workshop-hotspot__aura';
      aura.setAttribute('aria-hidden', 'true');
      el.append(aura, createR1PropSvg(spot.id), label);
    } else {
      el.append(createHotspotIcon(spot.paths), label);
    }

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
