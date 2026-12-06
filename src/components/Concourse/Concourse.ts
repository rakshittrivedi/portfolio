import { loadStory } from '../../lib/content';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { CONCOURSE_STALLS, mountStall, type StallHandle } from './Stall';
import './concourse.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

export const CONCOURSE_FALLBACK_NARRATION =
  'A station is not only platforms. It is the hall where people gather, the loudspeaker that carries one voice across a crowd, the reading room where long thoughts are written down. I speak to large audiences, I write research papers, and I do a good deal more than code.';

/**
 * Extracts the Act IV Concourse narration line verbatim from content/story.md.
 */
export function parseAct4NarrationLine(markdown: string): string {
  const row = /^\|\s*IV\.\s*The Concourse\s*\|[^|]+\|\s*(.+?)\s*\|$/m.exec(markdown)?.[1];
  if (row) {
    return row.replace(/\s*\(flourish[^)]*\)\s*$/i, '').trim();
  }
  return CONCOURSE_FALLBACK_NARRATION;
}

function createVaultBackdropSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'concourse__vault');
  svg.setAttribute('viewBox', '0 0 1600 900');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('aria-hidden', 'true');

  const archPaths = [
    'M 80 900 L 80 340 Q 800 40 1520 340 L 1520 900',
    'M 220 900 L 220 380 Q 800 130 1380 380 L 1380 900',
    'M 360 900 L 360 420 Q 800 220 1240 420 L 1240 900',
  ];
  for (const d of archPaths) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'rgba(240, 196, 138, 0.08)');
    p.setAttribute('stroke-width', '1.4');
    svg.appendChild(p);
  }
  return svg;
}

export interface ConcourseHandle {
  section: HTMLElement;
  stalls: StallHandle[];
  destroy: () => void;
}

/**
 * Mounts Act IV The Concourse (`#concourse`) with vaulted iron hall backdrop
 * and four expandable architectural stalls (`M8-T01`, `M8-T02`).
 */
export function mountConcourse(container: HTMLElement): ConcourseHandle {
  const section = document.createElement('section');
  section.id = 'concourse';
  section.className = 'concourse';
  section.dataset.scene = 'act4';
  section.setAttribute('aria-label', 'Act IV — The Concourse');

  const header = document.createElement('header');
  header.className = 'concourse__header';

  const kicker = document.createElement('p');
  kicker.className = 'concourse__kicker';
  kicker.textContent = '05 · GRAND CONCOURSE HALL';

  const narrationEl = document.createElement('p');
  narrationEl.className = 'concourse__narration';
  narrationEl.textContent = CONCOURSE_FALLBACK_NARRATION;
  header.append(kicker, narrationEl);

  const grid = document.createElement('div');
  grid.className = 'concourse__grid';
  const stalls = CONCOURSE_STALLS.map((def) => mountStall(grid, def));

  section.append(createVaultBackdropSvg(), header, grid);
  container.appendChild(section);

  let active = true;
  void loadStory()
    .then((markdown) => {
      if (active) {
        narrationEl.textContent = parseAct4NarrationLine(markdown);
      }
    })
    .catch(() => {});

  let entryTrigger: ScrollTrigger | null = null;
  if (prefersReducedMotion()) {
    gsap.set(narrationEl, { opacity: 1 });
  } else {
    entryTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        gsap.to(narrationEl, { opacity: 1, duration: 0.6, ease: 'expo.out' });
      },
    });
  }

  return {
    section,
    stalls,
    destroy() {
      active = false;
      entryTrigger?.kill();
      for (const s of stalls) {
        s.destroy();
      }
      section.remove();
    },
  };
}
