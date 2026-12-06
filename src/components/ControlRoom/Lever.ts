import './lever.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

export type LeverCategory = 'ml-rl' | 'signal-nlp' | 'embedded-geo' | 'web-research';

export interface LeverDefinition {
  id: string;
  label: string;
  skill: string;
  category: LeverCategory;
  relatedProjectIds: readonly string[];
}

export interface LeverHandle {
  element: HTMLElement;
  definition: LeverDefinition;
  getState: () => 'up' | 'down';
  setState: (next: 'up' | 'down') => void;
  toggle: () => 'up' | 'down';
  destroy: () => void;
}

const CATEGORY_COLORS: Record<LeverCategory, string> = {
  'ml-rl': 'var(--color-signal-red)',
  'signal-nlp': 'var(--color-led-amber)',
  'embedded-geo': 'var(--color-signal-green)',
  'web-research': '#5fe6ff',
};

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

export function getLeverBandColor(category: LeverCategory): string {
  return CATEGORY_COLORS[category];
}

/**
 * Mounts an accessible mechanical cabin lever (design.md § 8) with
 * up/down rotation (-35deg at pivot) and glowing track indicator segment.
 */
export function mountLever(
  container: HTMLElement,
  definition: LeverDefinition,
  onToggle?: (id: string, state: 'up' | 'down') => void,
): LeverHandle {
  let state: 'up' | 'down' = 'up';
  const bandColor = getLeverBandColor(definition.category);

  const el = document.createElement('div');
  el.className = 'lever-unit';
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-pressed', 'false');
  el.setAttribute('aria-label', `${definition.label} lever`);
  el.dataset.leverId = definition.id;
  el.dataset.state = 'up';
  el.style.color = bandColor;

  const svg = createSvgEl('svg', {
    class: 'lever-unit__svg',
    viewBox: '0 0 56 112',
    'aria-hidden': 'true',
  });

  // Base quadrant housing
  const slot = createSvgEl('rect', {
    x: '14',
    y: '78',
    width: '28',
    height: '14',
    rx: '3',
    fill: '#141821',
    stroke: 'rgba(240, 196, 138, 0.36)',
    'stroke-width': '1.2',
  });

  // Rotating lever arm (20x80 effective arm + brass handle cap + category band)
  const arm = createSvgEl('g', { class: 'lever-unit__arm' });
  arm.append(
    createSvgEl('rect', {
      x: '21',
      y: '12',
      width: '14',
      height: '74',
      rx: '5',
      fill: '#232833',
      stroke: 'rgba(238, 242, 244, 0.35)',
      'stroke-width': '1.2',
    }),
    // Painted category band
    createSvgEl('rect', {
      x: '21',
      y: '24',
      width: '14',
      height: '22',
      fill: bandColor,
    }),
    // Knob / grip
    createSvgEl('rect', {
      x: '18',
      y: '6',
      width: '20',
      height: '12',
      rx: '4',
      fill: '#e8dec8',
      stroke: 'rgba(240, 196, 138, 0.7)',
      'stroke-width': '1',
    }),
  );

  // Brass pivot disc
  const pivot = createSvgEl('circle', {
    cx: '28',
    cy: '86',
    r: '7.5',
    fill: '#c99f62',
    stroke: '#f0c48a',
    'stroke-width': '1.2',
  });

  // Illuminated interlocking track segment beneath pivot
  const trackPath = createSvgEl('path', {
    class: 'lever-unit__track',
    d: 'M 4 106 L 20 106 L 28 96 L 36 106 L 52 106',
    fill: 'none',
    stroke: bandColor,
    'stroke-width': '2.8',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  });

  svg.append(slot, arm, pivot, trackPath);

  const label = document.createElement('span');
  label.className = 'lever-unit__label';
  label.textContent = definition.label;

  el.append(svg, label);
  container.appendChild(el);

  const setState = (next: 'up' | 'down'): void => {
    state = next;
    el.dataset.state = state;
    el.setAttribute('aria-pressed', String(state === 'down'));
  };

  const toggle = (): 'up' | 'down' => {
    const next = state === 'up' ? 'down' : 'up';
    setState(next);
    onToggle?.(definition.id, next);
    return next;
  };

  const onClick = (): void => {
    toggle();
  };

  const onKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      toggle();
    }
  };

  el.addEventListener('click', onClick);
  el.addEventListener('keydown', onKeyDown);

  return {
    element: el,
    definition,
    getState: () => state,
    setState,
    toggle,
    destroy() {
      el.removeEventListener('click', onClick);
      el.removeEventListener('keydown', onKeyDown);
      el.remove();
    },
  };
}
