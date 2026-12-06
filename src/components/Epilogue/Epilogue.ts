import autographRaw from '../../../assets/autograph.svg?raw';
import { loadStory } from '../../lib/content';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import './epilogue.css';

const openFaceAssets = import.meta.glob<string>('../../../assets/source/people/open-face.png', {
  eager: true,
  import: 'default',
});

export const EPILOGUE_FALLBACK_LINE = "Just be kind. That's all.";

export const CONTACT_LINKS = [
  { label: 'Email', href: 'mailto:rakshittrivedi106@gmail.com', external: false },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/rakshit-trivedi-794b9234b',
    external: true,
  },
  { label: 'GitHub', href: 'https://github.com/rakshittrivedi', external: true },
] as const;

export function parseEpilogueLine(markdown: string): string {
  const row = /^\|\s*Epilogue\s*\|[^|]+\|\s*(.+?)\s*\|$/m.exec(markdown)?.[1];
  if (row) {
    return row.replace(/\s*\(flourish[^)]*\)\s*$/i, '').trim();
  }
  return EPILOGUE_FALLBACK_LINE;
}

function buildAutographReplayNode(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'epilogue__autograph';
  if (typeof DOMParser === 'undefined') {
    return wrap;
  }
  const doc = new DOMParser().parseFromString(autographRaw, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (svg instanceof SVGElement) {
    svg.setAttribute('aria-label', 'Rakshit autograph');
    const mask = svg.querySelector('mask');
    const maskedGroup = svg.querySelector('g[mask]');
    if (mask && maskedGroup) {
      const epilogueMaskId = 'autograph-mask-epilogue';
      mask.setAttribute('id', epilogueMaskId);
      maskedGroup.setAttribute('mask', `url(#${epilogueMaskId})`);
    }
    wrap.appendChild(document.importNode(svg, true));
  }
  return wrap;
}

function replayAutographPaths(container: HTMLElement): void {
  const maskPaths = Array.from(container.querySelectorAll('.autograph-mask-path'));
  if (maskPaths.length === 0) return;

  if (prefersReducedMotion()) {
    for (const p of maskPaths) {
      p.setAttribute('stroke-dasharray', '1');
      p.setAttribute('stroke-dashoffset', '0');
    }
    return;
  }

  for (const p of maskPaths) {
    p.setAttribute('stroke-dasharray', '1');
    p.setAttribute('stroke-dashoffset', '1');
  }
  const tl = gsap.timeline();
  maskPaths.forEach((p, idx) => {
    tl.to(
      p,
      {
        attr: { 'stroke-dashoffset': 0 },
        strokeDashoffset: 0,
        duration: 0.36,
        ease: 'sine.inOut',
      },
      idx * 0.24,
    );
  });
}

export interface EpilogueHandle {
  section: HTMLElement;
  destroy: () => void;
}

/**
 * Mounts the Epilogue dawn platform (`M11-T01`) with scroll-driven dawn horizon transition,
 * `open-face.png` cutout fade-in, Seed 1 autograph replay, closing line, and contact links.
 */
export function mountEpilogue(container: HTMLElement): EpilogueHandle {
  const section = document.createElement('section');
  section.id = 'epilogue';
  section.className = 'epilogue';
  section.dataset.scene = 'epilogue';
  section.setAttribute('aria-label', 'Epilogue — Dawn Platform');

  const sky = document.createElement('div');
  sky.className = 'epilogue__sky';
  sky.setAttribute('aria-hidden', 'true');

  const content = document.createElement('div');
  content.className = 'epilogue__content';

  const kicker = document.createElement('p');
  kicker.className = 'epilogue__kicker';
  kicker.textContent = '07 · DAWN PLATFORM';

  const cutoutWrap = document.createElement('div');
  cutoutWrap.className = 'epilogue__cutout';
  const cutoutSrc = Object.values(openFaceAssets)[0];
  if (cutoutSrc) {
    const img = document.createElement('img');
    img.src = cutoutSrc;
    img.alt = 'Rakshit Trivedi';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener(
      'error',
      () => {
        const ph = document.createElement('div');
        ph.className = 'epilogue__placeholder';
        ph.textContent = 'RT';
        cutoutWrap.replaceChildren(ph);
      },
      { once: true },
    );
    cutoutWrap.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'epilogue__placeholder';
    ph.textContent = 'RT';
    cutoutWrap.appendChild(ph);
  }

  const autographWrap = buildAutographReplayNode();

  const closing = document.createElement('h2');
  closing.className = 'epilogue__closing';
  closing.textContent = EPILOGUE_FALLBACK_LINE;

  const linksNav = document.createElement('nav');
  linksNav.className = 'epilogue__links';
  linksNav.setAttribute('aria-label', 'Contact links');
  for (const link of CONTACT_LINKS) {
    const a = document.createElement('a');
    a.className = 'epilogue__link';
    a.href = link.href;
    a.textContent = link.label;
    if (link.external) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    linksNav.appendChild(a);
  }

  content.append(kicker, cutoutWrap, autographWrap, closing, linksNav);
  section.append(sky, content);
  container.appendChild(section);

  let active = true;
  void loadStory()
    .then((md) => {
      if (active) {
        closing.textContent = parseEpilogueLine(md);
      }
    })
    .catch(() => {});

  let revealTrigger: ScrollTrigger | null = null;
  let skyTrigger: ScrollTrigger | null = null;
  if (prefersReducedMotion()) {
    gsap.set(cutoutWrap, { opacity: 1, y: 0 });
    replayAutographPaths(autographWrap);
  } else {
    skyTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'center center',
      scrub: true,
      onUpdate: (self) => {
        section.style.setProperty('--dawn-progress', self.progress.toFixed(2));
      },
    });
    revealTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        gsap.to(cutoutWrap, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: 'expo.out',
        });
        window.setTimeout(() => {
          if (active) {
            replayAutographPaths(autographWrap);
          }
        }, 250);
      },
    });
  }

  return {
    section,
    destroy() {
      active = false;
      skyTrigger?.kill();
      revealTrigger?.kill();
      section.remove();
    },
  };
}
