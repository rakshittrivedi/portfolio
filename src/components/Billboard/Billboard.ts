import { loadStory } from '../../lib/content';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import {
  initDragParallax,
  initMouseParallax,
  initTiltParallax,
  type DepthLayer,
} from '../../lib/parallax';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { DEPTH_COEFFICIENTS } from '../../lib/tokens';
import './billboard.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Optional asset lookup: returns empty map if owner cutout is absent.
const peopleAssets = import.meta.glob<string>('../../../assets/source/people/sunglasses.png', {
  eager: true,
  import: 'default',
});

/**
 * Extracts verbatim Prologue bio paragraphs from content/story.md up to "Tagline:".
 */
export function parsePrologueParagraphs(markdown: string): string[] {
  const startMatch = /^##\s+Prologue[^\n]*\n+/m.exec(markdown);
  if (!startMatch) {
    return [];
  }

  const afterHeader = markdown.slice(startMatch.index + startMatch[0].length);
  const stopIndex = afterHeader.search(/^(?:Tagline:|##\s+)/m);
  const block = stopIndex >= 0 ? afterHeader.slice(0, stopIndex) : afterHeader;

  return block
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
  return el;
}

function createBrickWallSvg(): SVGSVGElement {
  const svg = createSvgEl('svg', {
    class: 'billboard__wall-svg',
    width: '100%',
    height: '100%',
    'aria-hidden': 'true',
  });

  const defs = createSvgEl('defs', {});
  const pattern = createSvgEl('pattern', {
    id: 'platform-brick-pattern',
    width: '120',
    height: '60',
    patternUnits: 'userSpaceOnUse',
  });

  pattern.append(
    createSvgEl('rect', { width: '120', height: '60', fill: '#1b1714' }),
    createSvgEl('rect', { x: '2', y: '2', width: '56', height: '26', rx: '2', fill: '#2a221d' }),
    createSvgEl('rect', { x: '62', y: '2', width: '56', height: '26', rx: '2', fill: '#251e1a' }),
    createSvgEl('rect', { x: '-28', y: '32', width: '56', height: '26', rx: '2', fill: '#27201b' }),
    createSvgEl('rect', { x: '32', y: '32', width: '56', height: '26', rx: '2', fill: '#2c231e' }),
    createSvgEl('rect', { x: '92', y: '32', width: '56', height: '26', rx: '2', fill: '#241d19' }),
  );

  defs.appendChild(pattern);
  svg.append(
    defs,
    createSvgEl('rect', {
      width: '100%',
      height: '100%',
      fill: 'url(#platform-brick-pattern)',
    }),
  );

  return svg;
}

function createHoardingFrameSvg(): SVGSVGElement {
  const svg = createSvgEl('svg', {
    class: 'billboard__frame-svg',
    viewBox: '0 0 1200 720',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });

  svg.appendChild(
    createSvgEl('rect', {
      x: '8',
      y: '8',
      width: '1184',
      height: '704',
      rx: '6',
      fill: 'none',
      stroke: 'var(--color-station-yellow)',
      'stroke-width': '8',
    }),
  );

  return svg;
}

function createGrainOverlaySvg(): SVGSVGElement {
  const svg = createSvgEl('svg', {
    class: 'billboard__grain-svg',
    width: '100%',
    height: '100%',
    'aria-hidden': 'true',
  });

  const defs = createSvgEl('defs', {});
  const filter = createSvgEl('filter', { id: 'signal-grain-filter' });
  const turbulence = createSvgEl('feTurbulence', {
    type: 'fractalNoise',
    baseFrequency: '0.65',
    numOctaves: '3',
    stitchTiles: 'stitch',
  });
  const colorMatrix = createSvgEl('feColorMatrix', {
    type: 'matrix',
    values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.35 0',
  });

  filter.append(turbulence, colorMatrix);
  defs.appendChild(filter);

  svg.append(
    defs,
    createSvgEl('rect', {
      width: '100%',
      height: '100%',
      filter: 'url(#signal-grain-filter)',
    }),
  );

  return svg;
}

function createPortraitNode(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'billboard-layer billboard__portrait';

  const cutoutSrc = Object.values(peopleAssets)[0];
  const makePlaceholder = (): HTMLElement => {
    const box = document.createElement('div');
    box.className = 'billboard__portrait-placeholder';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Rakshit Trivedi');
    box.textContent = 'RT';
    return box;
  };

  if (cutoutSrc) {
    const img = document.createElement('img');
    img.className = 'billboard__portrait-img';
    img.src = cutoutSrc;
    img.alt = 'Rakshit Trivedi';
    img.width = 400;
    img.height = 600;
    img.decoding = 'async';
    img.addEventListener(
      'error',
      () => {
        wrap.replaceChildren(makePlaceholder());
      },
      { once: true },
    );

    const glint = document.createElement('span');
    glint.className = 'billboard__lens-glint';
    glint.setAttribute('aria-hidden', 'true');

    wrap.append(img, glint);
  } else {
    wrap.appendChild(makePlaceholder());
  }

  return wrap;
}

export interface BillboardHandle {
  element: HTMLElement;
  destroy: () => void;
}

/**
 * Mounts the 2.5D parallax Home Base Billboard (Prologue) inside `container`.
 */
export function mountBillboard(container: HTMLElement): BillboardHandle {
  const section = document.createElement('section');
  section.className = 'billboard';
  section.id = 'prologue';
  section.setAttribute('aria-labelledby', 'billboard-owner-name');

  // Layer 0: Platform wall texture
  const wallLayer = document.createElement('div');
  wallLayer.className = 'billboard-layer billboard__wall';
  wallLayer.appendChild(createBrickWallSvg());

  // Layer 1-2: Hoarding shadow + yellow frame
  const hoardingLayer = document.createElement('div');
  hoardingLayer.className = 'billboard-layer billboard__hoarding';
  hoardingLayer.appendChild(createHoardingFrameSvg());

  const stage = document.createElement('div');
  stage.className = 'billboard__stage';

  // Layer 3: Name type
  const nameLayer = document.createElement('div');
  nameLayer.className = 'billboard-layer billboard__title-wrap';
  const heading = document.createElement('h1');
  heading.id = 'billboard-owner-name';
  heading.className = 'billboard__name';
  heading.textContent = 'Rakshit Trivedi';
  nameLayer.appendChild(heading);

  // Layer 4: Long-form bio paragraphs from content/story.md
  const bioLayer = document.createElement('div');
  bioLayer.className = 'billboard-layer billboard__bio';

  const statusNote = document.createElement('p');
  statusNote.className = 'billboard__bio-paragraph';
  statusNote.textContent = 'Loading story...';
  bioLayer.appendChild(statusNote);

  // Layer 5: Cutout photo + scroll-linked lens glint
  const portraitLayer = createPortraitNode();

  stage.append(nameLayer, bioLayer, portraitLayer);

  // Layer 6: Light sweep (fixed to frame)
  const sweepLayer = document.createElement('div');
  sweepLayer.className = 'billboard-layer billboard__light-sweep';
  sweepLayer.setAttribute('aria-hidden', 'true');

  // Layer 7: Grain overlay (fixed to frame)
  const grainLayer = document.createElement('div');
  grainLayer.className = 'billboard-layer billboard__grain';
  grainLayer.setAttribute('aria-hidden', 'true');
  grainLayer.appendChild(createGrainOverlaySvg());

  section.append(wallLayer, hoardingLayer, stage, sweepLayer, grainLayer);
  container.appendChild(section);

  let active = true;
  void loadStory()
    .then((markdown) => {
      if (!active) {
        return;
      }
      const paragraphs = parsePrologueParagraphs(markdown);
      if (paragraphs.length === 0) {
        return;
      }
      const nodes = paragraphs.map((text, idx) => {
        const p = document.createElement('p');
        p.className = 'billboard__bio-paragraph';
        p.style.setProperty('--z-depth', `${idx * 4}px`);
        p.textContent = text;
        return p;
      });
      bioLayer.replaceChildren(...nodes);
    })
    .catch(() => {
      if (active) {
        statusNote.textContent = '';
      }
    });

  const depthLayers: DepthLayer[] = [
    { el: wallLayer, depthX: DEPTH_COEFFICIENTS.bg, depthY: DEPTH_COEFFICIENTS.bg },
    { el: hoardingLayer, depthX: DEPTH_COEFFICIENTS.mid1, depthY: DEPTH_COEFFICIENTS.mid1 },
    { el: nameLayer, depthX: DEPTH_COEFFICIENTS.mid2, depthY: DEPTH_COEFFICIENTS.mid2 },
    { el: bioLayer, depthX: DEPTH_COEFFICIENTS.mid2 * 1.4, depthY: DEPTH_COEFFICIENTS.mid2 * 1.4 },
    { el: portraitLayer, depthX: DEPTH_COEFFICIENTS.near, depthY: DEPTH_COEFFICIENTS.near },
  ];

  const stopMouse = initMouseParallax(depthLayers);
  const stopTilt = initTiltParallax(depthLayers);
  const stopDrag = initDragParallax(depthLayers);

  let glintTween: gsap.core.Tween | null = null;
  const glintEl = portraitLayer.querySelector<HTMLElement>('.billboard__lens-glint');
  if (glintEl && !prefersReducedMotion()) {
    glintTween = gsap.to(glintEl, {
      xPercent: 180,
      opacity: 0.45,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });
  }

  return {
    element: section,
    destroy() {
      active = false;
      stopMouse();
      stopTilt();
      stopDrag();
      glintTween?.scrollTrigger?.kill();
      glintTween?.kill();
      ScrollTrigger.refresh();
      section.remove();
    },
  };
}
