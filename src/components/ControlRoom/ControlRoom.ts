import { loadStory } from '../../lib/content';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { mountLever, type LeverDefinition, type LeverHandle } from './Lever';
import {
  computeRelatedProjectUnion,
  mountControlProjectPanel,
  type ProjectPanelHandle,
} from './ProjectPanel';
import './controlroom.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

const controlDirectorAssets = import.meta.glob<string>(
  '../../../assets/generated/control-director.webp',
  {
    eager: true,
    import: 'default',
  },
);

export const CONTROL_ROOM_FALLBACK_NARRATION =
  'In a control room nothing moves unless somebody decides it should. Every lever here is something I had to learn to pull.';

// TODO: confirm Control Room lever mappings against repositories (C-09, D-05 in LAUNCH-CHECKLIST)
export const CONTROL_ROOM_LEVERS: readonly LeverDefinition[] = [
  {
    id: 'ml',
    label: 'Machine Learning',
    skill: 'Machine Learning',
    category: 'ml-rl',
    relatedProjectIds: ['neurospeak', 'eeg-rl', 'stock', 'lendiq'],
  },
  {
    id: 'rl',
    label: 'Reinforcement Learning',
    skill: 'Reinforcement Learning',
    category: 'ml-rl',
    relatedProjectIds: ['eeg-rl'],
  },
  {
    id: 'signal-processing',
    label: 'Signal Processing',
    skill: 'Signal Processing',
    category: 'signal-nlp',
    relatedProjectIds: ['neurospeak', 'eeg-rl'],
  },
  {
    id: 'nlp',
    label: 'NLP',
    skill: 'NLP',
    category: 'signal-nlp',
    relatedProjectIds: ['lendiq'],
  },
  {
    id: 'embedded',
    label: 'Embedded Systems (ESP32)',
    skill: 'Embedded Systems (ESP32)',
    category: 'embedded-geo',
    relatedProjectIds: ['neurospeak'],
  },
  {
    id: 'geospatial',
    label: 'Geospatial AI',
    skill: 'Geospatial AI',
    category: 'embedded-geo',
    relatedProjectIds: ['urbaniq', 'geoai'],
  },
  {
    id: 'python-numpy',
    label: 'Python & NumPy',
    skill: 'Python & NumPy',
    category: 'web-research',
    relatedProjectIds: ['stock', 'eeg-rl'],
  },
  {
    id: 'web',
    label: 'Full-Stack Web',
    skill: 'Full-Stack Web',
    category: 'web-research',
    relatedProjectIds: ['lendiq', 'urbaniq'],
  },
  {
    id: 'research',
    label: 'Research Writing',
    skill: 'Research Writing',
    category: 'web-research',
    relatedProjectIds: ['eeg-rl'],
  },
  {
    id: 'speaking',
    label: 'Public Speaking',
    skill: 'Public Speaking',
    category: 'web-research',
    relatedProjectIds: [],
  },
];

/**
 * Extracts the Act III Control Room narration line verbatim from content/story.md.
 */
export function parseAct3NarrationLine(markdown: string): string {
  const row = /^\|\s*III\.\s*The Control Room\s*\|[^|]+\|\s*(.+?)\s*\|$/m.exec(markdown)?.[1];
  if (row) {
    return row.replace(/\s*\(flourish[^)]*\)\s*$/i, '').trim();
  }
  return CONTROL_ROOM_FALLBACK_NARRATION;
}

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

function createCabinBackdropSvg(): SVGSVGElement {
  const svg = createSvgEl('svg', {
    class: 'control-room__backdrop',
    viewBox: '0 0 1600 900',
    preserveAspectRatio: 'xMidYMid slice',
    'aria-hidden': 'true',
  });

  svg.append(
    // Overhead cabin lantern & perspective window bays
    createSvgEl('path', {
      d: 'M 760 0 L 840 0 L 822 48 L 778 48 Z',
      fill: 'rgba(240, 196, 138, 0.22)',
      stroke: 'rgba(240, 196, 138, 0.5)',
    }),
    createSvgEl('rect', {
      x: '110',
      y: '115',
      width: '320',
      height: '185',
      rx: '6',
      fill: 'rgba(95, 230, 255, 0.03)',
      stroke: 'rgba(240, 196, 138, 0.14)',
    }),
    createSvgEl('rect', {
      x: '1170',
      y: '115',
      width: '320',
      height: '185',
      rx: '6',
      fill: 'rgba(95, 230, 255, 0.03)',
      stroke: 'rgba(240, 196, 138, 0.14)',
    }),
  );

  return svg;
}

function createMimicBoardSvg(): SVGSVGElement {
  const svg = createSvgEl('svg', {
    class: 'control-room__mimic-svg',
    viewBox: '0 0 960 92',
    'aria-hidden': 'true',
  });

  svg.append(
    createSvgEl('rect', {
      x: '6',
      y: '6',
      width: '948',
      height: '80',
      rx: '8',
      fill: 'rgba(13, 16, 23, 0.85)',
      stroke: 'rgba(240, 196, 138, 0.24)',
    }),
    // Main line tracks + turnout crossover paths
    createSvgEl('path', {
      d: 'M 48 34 L 912 34 M 48 58 L 912 58 M 240 34 L 290 58 M 520 58 L 570 34 M 720 34 L 770 58',
      fill: 'none',
      stroke: 'rgba(238, 242, 244, 0.22)',
      'stroke-width': '2',
    }),
    // Travelling telemetry pulse wave along primary cabin bus
    createSvgEl('path', {
      class: 'control-room__mimic-pulse',
      pathLength: '100',
      d: 'M 48 34 L 912 34',
      fill: 'none',
      stroke: 'rgba(95, 230, 255, 0.65)',
      'stroke-width': '2',
      'stroke-linecap': 'round',
    }),
  );

  const stops = [120, 360, 620, 840];
  for (const cx of stops) {
    svg.appendChild(
      createSvgEl('circle', {
        cx: String(cx),
        cy: '34',
        r: '5',
        fill: '#f0c48a',
      }),
    );
  }
  return svg;
}

function createGrainOverlaySvg(): SVGSVGElement {
  const svg = createSvgEl('svg', { class: 'control-room__grain', 'aria-hidden': 'true' });
  const defs = createSvgEl('defs', {});
  const filter = createSvgEl('filter', { id: 'control-grain-filter' });
  filter.append(
    createSvgEl('feTurbulence', {
      type: 'fractalNoise',
      baseFrequency: '0.65',
      numOctaves: '3',
      stitchTiles: 'stitch',
    }),
    createSvgEl('feColorMatrix', {
      type: 'matrix',
      values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0',
    }),
  );
  defs.appendChild(filter);
  svg.append(
    defs,
    createSvgEl('rect', { width: '100%', height: '100%', filter: 'url(#control-grain-filter)' }),
  );
  return svg;
}

export interface ControlRoomHandle {
  section: HTMLElement;
  levers: LeverHandle[];
  panel: ProjectPanelHandle;
  destroy: () => void;
}

/**
 * Mounts Act III Control Room (`#act-3`) with 10 category-coded interlocking levers
 * and sliding union project panel (`M7-T01` .. `M7-T03`).
 */
export function mountControlRoom(container: HTMLElement): ControlRoomHandle {
  const section = document.createElement('section');
  section.id = 'act-3';
  section.className = 'control-room';
  section.dataset.scene = 'act3';
  section.setAttribute('aria-label', 'Act III — Control Room');

  const header = document.createElement('header');
  header.className = 'control-room__header';
  const kicker = document.createElement('p');
  kicker.className = 'control-room__kicker';
  kicker.textContent = '04 · CONTROL CABIN INTERLOCK';

  const narrationEl = document.createElement('p');
  narrationEl.className = 'control-room__narration';
  narrationEl.textContent = CONTROL_ROOM_FALLBACK_NARRATION;
  header.append(kicker, narrationEl);

  const stage = document.createElement('div');
  stage.className = 'control-room__stage';

  const directorSrc = Object.values(controlDirectorAssets)[0];
  let portraitWrap: HTMLDivElement | null = null;
  if (directorSrc) {
    portraitWrap = document.createElement('div');
    portraitWrap.className = 'control-room__portrait';
    portraitWrap.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.src = directorSrc;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    portraitWrap.appendChild(img);
    stage.appendChild(portraitWrap);
  } else {
    stage.dataset.solo = 'true';
  }

  const consoleCol = document.createElement('div');
  consoleCol.className = 'control-room__console';

  const mimic = document.createElement('div');
  mimic.className = 'control-room__mimic';
  mimic.appendChild(createMimicBoardSvg());

  const frame = document.createElement('div');
  frame.className = 'control-room__frame';

  consoleCol.append(mimic, frame);
  stage.appendChild(consoleCol);

  section.append(createCabinBackdropSvg(), createGrainOverlaySvg(), header, stage);
  container.appendChild(section);

  const pulledIds = new Set<string>();
  const levers: LeverHandle[] = [];

  const syncPanelFromLevers = (): void => {
    const activeDefs = levers
      .filter((l) => pulledIds.has(l.definition.id))
      .map((l) => l.definition);
    const union = computeRelatedProjectUnion(activeDefs.map((d) => d.relatedProjectIds));
    panel.updateProjects(
      union,
      activeDefs.map((d) => d.label),
    );
  };

  const panel = mountControlProjectPanel(section, () => {
    pulledIds.clear();
    for (const lever of levers) {
      lever.setState('up');
    }
  });

  for (const def of CONTROL_ROOM_LEVERS) {
    const handle = mountLever(frame, def, (id, nextState) => {
      if (nextState === 'down') {
        pulledIds.add(id);
      } else {
        pulledIds.delete(id);
      }
      syncPanelFromLevers();
    });
    levers.push(handle);
  }

  let active = true;
  void loadStory()
    .then((markdown) => {
      if (active) {
        narrationEl.textContent = parseAct3NarrationLine(markdown);
      }
    })
    .catch(() => {});

  let entryTrigger: ScrollTrigger | null = null;
  if (prefersReducedMotion()) {
    gsap.set(narrationEl, { opacity: 1 });
    if (portraitWrap) gsap.set(portraitWrap, { opacity: 1, y: 0 });
  } else {
    entryTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        gsap.to(narrationEl, { opacity: 1, duration: 0.6, ease: 'expo.out' });
        if (portraitWrap) {
          gsap.fromTo(
            portraitWrap,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.75, ease: 'expo.out' },
          );
        }
        gsap.fromTo(
          levers.map((l) => l.element),
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, ease: 'expo.out' },
        );
      },
    });
  }

  return {
    section,
    levers,
    panel,
    destroy() {
      active = false;
      entryTrigger?.kill();
      panel.destroy();
      for (const lever of levers) {
        lever.destroy();
      }
      section.remove();
    },
  };
}
