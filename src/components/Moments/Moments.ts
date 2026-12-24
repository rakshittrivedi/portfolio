import { loadStory } from '../../lib/content';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import {
  mountLightbox,
  webpToAvifUrl,
  type EventGalleryItem,
  type LightboxHandle,
} from './Lightbox';
import './moments.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

export const MOMENTS_FALLBACK_NARRATION =
  'Every photograph on this wall is a platform I once stood on.';

/**
 * Extracts Act V Moments narration line verbatim from content/story.md.
 */
export function parseAct5NarrationLine(markdown: string): string {
  const row = /^\|\s*V\.\s*Moments\s*\|[^|]+\|\s*(.+?)\s*\|$/m.exec(markdown)?.[1];
  if (row) {
    return row.replace(/\s*\(flourish[^)]*\)\s*$/i, '').trim();
  }
  return MOMENTS_FALLBACK_NARRATION;
}

export function parseEventsJson(raw: unknown): EventGalleryItem[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      slug: typeof item.slug === 'string' ? item.slug : '',
      name: typeof item.name === 'string' ? item.name : 'Event',
      year: typeof item.year === 'string' ? item.year : '',
      cover: typeof item.cover === 'string' ? item.cover : '',
      photos: Array.isArray(item.photos)
        ? item.photos.filter((p): p is string => typeof p === 'string')
        : [],
    }))
    .filter((item) => item.cover.length > 0);
}

async function fetchEvents(): Promise<EventGalleryItem[]> {
  const res = await fetch('/events.json');
  if (!res.ok) {
    return [];
  }
  return parseEventsJson(await res.json());
}

function createHoardingFrameSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'hoarding__frame');
  svg.setAttribute('viewBox', '0 0 400 260');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');

  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('x', '1');
  rect.setAttribute('y', '1');
  rect.setAttribute('width', '398');
  rect.setAttribute('height', '258');
  rect.setAttribute('rx', '6');
  rect.setAttribute('fill', 'none');
  rect.setAttribute('stroke', 'rgba(240, 196, 138, 0.32)');
  rect.setAttribute('stroke-width', '1');
  svg.appendChild(rect);

  const cornerGroup = document.createElementNS(SVG_NS, 'g');
  cornerGroup.setAttribute('fill', 'none');
  cornerGroup.setAttribute('stroke', 'var(--color-station-yellow)');
  cornerGroup.setAttribute('stroke-width', '1.6');
  cornerGroup.setAttribute('stroke-linecap', 'square');
  for (const d of [
    'M 1 18 L 1 6 Q 1 1 6 1 L 18 1',
    'M 382 1 L 394 1 Q 399 1 399 6 L 399 18',
    'M 1 242 L 1 254 Q 1 259 6 259 L 18 259',
    'M 382 259 L 394 259 Q 399 259 399 254 L 399 242',
  ]) {
    const corner = document.createElementNS(SVG_NS, 'path');
    corner.setAttribute('d', d);
    cornerGroup.appendChild(corner);
  }
  svg.appendChild(cornerGroup);
  return svg;
}

export interface MomentsHandle {
  section: HTMLElement;
  lightbox: LightboxHandle;
  destroy: () => void;
}

/**
 * Mounts Act V Moments Photo Wall (`#moments`) reading `/events.json`
 * and launching the accessible gallery Lightbox (`M9-T01`, `M9-T02`).
 */
export function mountMoments(container: HTMLElement): MomentsHandle {
  const section = document.createElement('section');
  section.id = 'moments';
  section.className = 'moments';
  section.dataset.scene = 'act5';
  section.setAttribute('aria-label', 'Act V — Moments');

  const header = document.createElement('header');
  header.className = 'moments__header';

  const kicker = document.createElement('p');
  kicker.className = 'moments__kicker';
  kicker.textContent = '06 · PLATFORM GALLERY';

  const narrationEl = document.createElement('p');
  narrationEl.className = 'moments__narration';
  narrationEl.textContent = MOMENTS_FALLBACK_NARRATION;
  header.append(kicker, narrationEl);

  const grid = document.createElement('div');
  grid.className = 'moments__grid';

  section.append(header, grid);
  container.appendChild(section);

  const lightbox = mountLightbox(section);
  const cleanups: Array<() => void> = [];

  const renderEvents = (events: readonly EventGalleryItem[]): void => {
    const cards = events.map((ev) => {
      const card = document.createElement('article');
      card.className = 'hoarding';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', `Open ${ev.name} (${ev.year}) gallery`);

      const media = document.createElement('div');
      media.className = 'hoarding__media';

      const picture = document.createElement('picture');
      picture.className = 'hoarding__picture';
      const source = document.createElement('source');
      source.type = 'image/avif';
      source.srcset = webpToAvifUrl(ev.cover);

      const img = document.createElement('img');
      img.src = ev.cover;
      img.alt = `${ev.name} event photo`;
      img.loading = 'lazy';
      img.decoding = 'async';

      picture.append(source, img);
      media.appendChild(picture);

      const meta = document.createElement('div');
      meta.className = 'hoarding__meta';

      const caption = document.createElement('h3');
      caption.className = 'hoarding__caption';
      caption.textContent = `${ev.name}, ${ev.year}`;

      const count = document.createElement('span');
      count.className = 'hoarding__count';
      count.textContent = `${ev.photos.length} photos`;

      meta.append(caption, count);
      card.append(createHoardingFrameSvg(), media, meta);

      const onActivate = (): void => {
        lightbox.openEvent(ev, 0);
      };
      const onKey = (k: KeyboardEvent): void => {
        if (k.key === 'Enter' || k.key === ' ') {
          k.preventDefault();
          onActivate();
        }
      };
      card.addEventListener('click', onActivate);
      card.addEventListener('keydown', onKey);
      cleanups.push(() => {
        card.removeEventListener('click', onActivate);
        card.removeEventListener('keydown', onKey);
      });

      return card;
    });

    grid.replaceChildren(...cards);
  };

  let active = true;
  void loadStory()
    .then((markdown) => {
      if (active) {
        narrationEl.textContent = parseAct5NarrationLine(markdown);
      }
    })
    .catch(() => {});

  let revealDone = false;
  const animateCards = (): void => {
    const cardEls = Array.from(grid.children);
    if (cardEls.length === 0) return;
    if (prefersReducedMotion()) {
      gsap.set(cardEls, { opacity: 1, y: 0, scale: 1 });
      return;
    }
    gsap.fromTo(
      cardEls,
      { opacity: 0, y: 18, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.65, stagger: 0.09, ease: 'expo.out' },
    );
  };

  void fetchEvents()
    .then((events) => {
      if (active) {
        renderEvents(events);
        if (revealDone) {
          animateCards();
        }
      }
    })
    .catch(() => {});

  let entryTrigger: ScrollTrigger | null = null;
  if (prefersReducedMotion()) {
    gsap.set(narrationEl, { opacity: 1 });
    revealDone = true;
  } else {
    entryTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        revealDone = true;
        gsap.to(narrationEl, { opacity: 1, duration: 0.6, ease: 'expo.out' });
        animateCards();
      },
    });
  }

  return {
    section,
    lightbox,
    destroy() {
      active = false;
      entryTrigger?.kill();
      for (const fn of cleanups) {
        fn();
      }
      lightbox.destroy();
      section.remove();
    },
  };
}
