import chromeJson from '../../../content/chrome.json';
import { loadStory } from '../../lib/content';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import {
  initDragParallax,
  initMouseParallax,
  initTiltParallax,
  type DepthLayer,
} from '../../lib/parallax';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { isR1Enabled } from '../../lib/revision';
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

/**
 * Splits paragraph 1 into a two-sentence large editorial lead + remaining text.
 */
export function splitBillboardLeadSentences(paragraph: string): {
  lead: string;
  rest: string;
} {
  const trimmed = paragraph.trim();
  if (!trimmed) {
    return { lead: '', rest: '' };
  }
  const sentenceMatches = trimmed.match(/[^.!?]+[.!?]+(?:\s+|$)/g);
  if (!sentenceMatches || sentenceMatches.length <= 2) {
    return { lead: trimmed, rest: '' };
  }
  const lead = `${sentenceMatches[0] ?? ''}${sentenceMatches[1] ?? ''}`.trim();
  const rest = trimmed.slice(lead.length).trim();
  return { lead, rest };
}

function createR1StationBackdropSvg(): SVGSVGElement {
  const svg = createSvgEl('svg', {
    class: 'billboard__station-svg',
    viewBox: '0 0 1440 900',
    preserveAspectRatio: 'xMidYMid slice',
    'aria-hidden': 'true',
  });

  const defs = createSvgEl('defs', {});
  const skyGrad = createSvgEl('linearGradient', {
    id: 'r1-station-sky',
    x1: '0%',
    y1: '0%',
    x2: '0%',
    y2: '100%',
  });
  skyGrad.append(
    createSvgEl('stop', { offset: '0%', 'stop-color': '#050609' }),
    createSvgEl('stop', { offset: '55%', 'stop-color': '#0a0d14' }),
    createSvgEl('stop', { offset: '100%', 'stop-color': '#07080b' }),
  );

  const lampGlowLeft = createSvgEl('radialGradient', {
    id: 'r1-lamp-glow-left',
    cx: '30%',
    cy: '8%',
    r: '52%',
  });
  lampGlowLeft.append(
    createSvgEl('stop', { offset: '0%', 'stop-color': '#f0c48a', 'stop-opacity': '0.28' }),
    createSvgEl('stop', { offset: '42%', 'stop-color': '#f0c48a', 'stop-opacity': '0.09' }),
    createSvgEl('stop', { offset: '100%', 'stop-color': '#07080b', 'stop-opacity': '0' }),
  );

  const lampGlowRight = createSvgEl('radialGradient', {
    id: 'r1-lamp-glow-right',
    cx: '74%',
    cy: '14%',
    r: '56%',
  });
  lampGlowRight.append(
    createSvgEl('stop', { offset: '0%', 'stop-color': '#f4d1a0', 'stop-opacity': '0.32' }),
    createSvgEl('stop', { offset: '48%', 'stop-color': '#c7894a', 'stop-opacity': '0.1' }),
    createSvgEl('stop', { offset: '100%', 'stop-color': '#07080b', 'stop-opacity': '0' }),
  );

  const beamGrad = createSvgEl('linearGradient', {
    id: 'r1-lamp-beam',
    x1: '0%',
    y1: '0%',
    x2: '0%',
    y2: '100%',
  });
  beamGrad.append(
    createSvgEl('stop', { offset: '0%', 'stop-color': '#f4d1a0', 'stop-opacity': '0.24' }),
    createSvgEl('stop', { offset: '45%', 'stop-color': '#f0c48a', 'stop-opacity': '0.07' }),
    createSvgEl('stop', { offset: '100%', 'stop-color': '#07080b', 'stop-opacity': '0' }),
  );

  const bokehBlur = createSvgEl('filter', { id: 'r1-bokeh-blur' });
  bokehBlur.appendChild(createSvgEl('feGaussianBlur', { stdDeviation: '9' }));

  defs.append(skyGrad, lampGlowLeft, lampGlowRight, beamGrad, bokehBlur);

  // Night canvas + dual sodium lamp atmospheric cones + diagonal volumetric lamp shafts
  svg.append(
    defs,
    createSvgEl('rect', { width: '1440', height: '900', fill: 'url(#r1-station-sky)' }),
    createSvgEl('rect', { width: '1440', height: '900', fill: 'url(#r1-lamp-glow-left)' }),
    createSvgEl('rect', { width: '1440', height: '900', fill: 'url(#r1-lamp-glow-right)' }),
    createSvgEl('polygon', {
      points: '370,74 440,74 620,860 150,860',
      fill: 'url(#r1-lamp-beam)',
      opacity: '0.68',
    }),
    createSvgEl('polygon', {
      points: '1020,74 1110,74 1340,860 760,860',
      fill: 'url(#r1-lamp-beam)',
      opacity: '0.92',
    }),
  );

  // Distant receding platform signal & tail-lamp bokeh orbs
  const bokehGroup = createSvgEl('g', { filter: 'url(#r1-bokeh-blur)', opacity: '0.65' });
  const bokehDots = [
    { cx: '835', cy: '418', r: '14', fill: '#f0c48a' },
    { cx: '910', cy: '446', r: '9', fill: '#ff8a96' },
    { cx: '1025', cy: '396', r: '12', fill: '#5fe6ff' },
    { cx: '1155', cy: '430', r: '16', fill: '#f0c48a' },
    { cx: '260', cy: '465', r: '10', fill: '#ffaa00' },
  ];
  for (const b of bokehDots) {
    bokehGroup.appendChild(createSvgEl('circle', b));
  }
  svg.appendChild(bokehGroup);

  // Perspective railway canopy girders & horizon platform lines
  const canopyGroup = createSvgEl('g', {
    fill: 'none',
    stroke: 'rgba(236, 228, 212, 0.11)',
    'stroke-width': '1',
  });
  const girders = [
    'M 0 110 L 980 420',
    'M 340 0 L 980 420',
    'M 1440 90 L 980 420',
    'M 0 640 L 980 420',
    'M 1440 720 L 980 420',
    'M 120 720 L 1360 720',
    'M 210 190 Q 720 120 1260 190',
    'M 280 265 Q 720 210 1180 265',
    'M 120 148 L 360 226 M 360 226 L 600 302 M 840 165 L 1160 260',
  ];
  for (const d of girders) {
    canopyGroup.appendChild(createSvgEl('path', { d }));
  }

  // Far platform steel rails converging toward the sodium vanishing point
  const railsGroup = createSvgEl('g', {
    fill: 'none',
    stroke: 'rgba(240, 196, 138, 0.14)',
    'stroke-width': '1.1',
  });
  for (const d of ['M 540 900 L 980 432', 'M 690 900 L 998 432', 'M 580 780 L 760 780']) {
    railsGroup.appendChild(createSvgEl('path', { d }));
  }

  // Subtle Mewar arch silhouette & station clock tower outline on horizon
  const silhouette = createSvgEl('path', {
    d: 'M 0 580 L 140 580 L 160 548 C 185 520 215 520 240 548 L 260 580 L 1160 580 L 1190 540 L 1220 510 L 1250 540 L 1280 580 L 1440 580 L 1440 900 L 0 900 Z',
    fill: 'rgba(10, 12, 18, 0.72)',
    stroke: 'rgba(240, 196, 138, 0.12)',
    'stroke-width': '1',
  });

  svg.append(canopyGroup, railsGroup, silhouette);
  return svg;
}

function createR1HoardingFrameSvg(): SVGSVGElement {
  const svg = createSvgEl('svg', {
    class: 'billboard__frame-svg',
    viewBox: '0 0 1200 720',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });

  // Architectural recessed bronze frame with overhead station lamp brackets
  svg.append(
    createSvgEl('rect', {
      x: '14',
      y: '14',
      width: '1172',
      height: '692',
      rx: '8',
      fill: 'none',
      stroke: 'rgba(240, 196, 138, 0.28)',
      'stroke-width': '1.5',
    }),
    createSvgEl('rect', {
      x: '24',
      y: '24',
      width: '1152',
      height: '672',
      rx: '4',
      fill: 'none',
      stroke: 'rgba(255, 255, 255, 0.06)',
      'stroke-width': '1',
    }),
    // Left and right gooseneck hoarding lamp hoods
    createSvgEl('path', {
      d: 'M 290 14 L 310 0 M 268 18 L 332 18 L 320 8 L 280 8 Z',
      fill: 'rgba(240, 196, 138, 0.35)',
      stroke: 'rgba(240, 196, 138, 0.55)',
      'stroke-width': '1',
    }),
    createSvgEl('path', {
      d: 'M 890 14 L 910 0 M 868 18 L 932 18 L 920 8 L 880 8 Z',
      fill: 'rgba(240, 196, 138, 0.35)',
      stroke: 'rgba(240, 196, 138, 0.55)',
      'stroke-width': '1',
    }),
  );

  return svg;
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
    img.decoding = 'sync';
    img.loading = 'eager';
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
  const r1 = isR1Enabled();
  const section = document.createElement('section');
  section.className = 'billboard';
  section.id = 'prologue';
  section.setAttribute('aria-labelledby', 'billboard-owner-name');

  // Layer 0: Platform backdrop (R1 obsidian night station vs M4 brick wall)
  const wallLayer = document.createElement('div');
  wallLayer.className = 'billboard-layer billboard__wall';
  wallLayer.appendChild(r1 ? createR1StationBackdropSvg() : createBrickWallSvg());

  // Layer 1-2: Hoarding shadow + architectural frame
  const hoardingLayer = document.createElement('div');
  hoardingLayer.className = 'billboard-layer billboard__hoarding';
  hoardingLayer.appendChild(r1 ? createR1HoardingFrameSvg() : createHoardingFrameSvg());

  const stage = document.createElement('div');
  stage.className = 'billboard__stage';

  // Layer 3: Name type (behind head in R1, across top in M4)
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

  if (r1) {
    const kicker = document.createElement('p');
    kicker.className = 'billboard__kicker';
    kicker.textContent = `${chromeJson.stations[0]?.code ?? '01'} · ${chromeJson.stations[0]?.name ?? 'Udaipur Platform'}`;

    const headline = document.createElement('p');
    headline.className = 'billboard__headline';
    headline.textContent = chromeJson.hero.headline;

    const leadPlaceholder = document.createElement('p');
    leadPlaceholder.className = 'billboard__bio-lead';
    leadPlaceholder.textContent = 'Loading story...';

    bioLayer.append(kicker, headline, leadPlaceholder);
  } else {
    const statusNote = document.createElement('p');
    statusNote.className = 'billboard__bio-paragraph';
    statusNote.textContent = 'Loading story...';
    bioLayer.appendChild(statusNote);
  }

  // Layer 5: Cutout photo + scroll-linked lens glint
  const portraitLayer = createPortraitNode();

  stage.append(nameLayer, bioLayer, portraitLayer);

  // Foreground platform steel stanchion / handrail depth silhouette for R1 2.5D depth
  let fgDepthLayer: HTMLElement | null = null;
  if (r1) {
    fgDepthLayer = document.createElement('div');
    fgDepthLayer.className = 'billboard-layer billboard__fg-silhouette';
    fgDepthLayer.setAttribute('aria-hidden', 'true');
  }

  // Layer 6: Light sweep (fixed to frame)
  const sweepLayer = document.createElement('div');
  sweepLayer.className = 'billboard-layer billboard__light-sweep';
  sweepLayer.setAttribute('aria-hidden', 'true');

  // Layer 7: Grain overlay (fixed to frame)
  const grainLayer = document.createElement('div');
  grainLayer.className = 'billboard-layer billboard__grain';
  grainLayer.setAttribute('aria-hidden', 'true');
  grainLayer.appendChild(createGrainOverlaySvg());

  if (fgDepthLayer) {
    section.append(wallLayer, hoardingLayer, stage, fgDepthLayer, sweepLayer, grainLayer);
  } else {
    section.append(wallLayer, hoardingLayer, stage, sweepLayer, grainLayer);
  }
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

      if (r1) {
        const kicker = document.createElement('p');
        kicker.className = 'billboard__kicker';
        kicker.textContent = `${chromeJson.stations[0]?.code ?? '01'} · ${chromeJson.stations[0]?.name ?? 'Udaipur Platform'}`;

        const headline = document.createElement('p');
        headline.className = 'billboard__headline';
        headline.textContent = chromeJson.hero.headline;

        const [firstPara = '', ...otherParas] = paragraphs;
        const { lead, rest } = splitBillboardLeadSentences(firstPara);

        const leadEl = document.createElement('p');
        leadEl.className = 'billboard__bio-lead';
        leadEl.textContent = lead;

        const captionsDeck = document.createElement('div');
        captionsDeck.className = 'billboard__captions';

        const captionTexts = [rest, ...otherParas].filter((t) => t.length > 0);
        const navRow = document.createElement('div');
        navRow.className = 'billboard__caption-tabs';
        navRow.setAttribute('role', 'tablist');
        navRow.setAttribute('aria-label', 'Story notes');

        const activeCard = document.createElement('p');
        activeCard.className = 'billboard__caption-card';

        const tabButtons: HTMLButtonElement[] = [];
        const selectBeat = (index: number): void => {
          const text = captionTexts[index] ?? '';
          activeCard.textContent = text;
          activeCard.dataset.captionDepth = String((index % 3) + 1);
          tabButtons.forEach((btn, idx) => {
            btn.setAttribute('aria-selected', String(idx === index));
            btn.dataset.active = String(idx === index);
          });
        };

        captionTexts.forEach((_, idx) => {
          const tab = document.createElement('button');
          tab.type = 'button';
          tab.className = 'billboard__caption-tab';
          tab.setAttribute('role', 'tab');
          tab.textContent = `0${idx + 1}`;
          tab.setAttribute('aria-label', `Story note ${idx + 1}`);
          tab.addEventListener('click', () => {
            selectBeat(idx);
          });
          tabButtons.push(tab);
          navRow.appendChild(tab);
        });

        selectBeat(0);
        captionsDeck.append(navRow, activeCard);

        // Keep full plain-text paragraphs in DOM for skip mode & assistive tech.
        const fullTextRegion = document.createElement('div');
        fullTextRegion.className = 'billboard__sr-only';
        for (const pText of otherParas) {
          const p = document.createElement('p');
          p.textContent = pText;
          fullTextRegion.appendChild(p);
        }

        const promptEl = document.createElement('p');
        promptEl.className = 'billboard__scroll-hint';
        promptEl.textContent = chromeJson.hero.tagline;

        bioLayer.replaceChildren(kicker, headline, leadEl, captionsDeck, promptEl, fullTextRegion);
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
        const fallbackNode = bioLayer.querySelector<HTMLElement>(
          '.billboard__bio-paragraph, .billboard__bio-lead',
        );
        if (fallbackNode) {
          fallbackNode.textContent = '';
        }
      }
    });

  const depthLayers: DepthLayer[] = [
    { el: wallLayer, depthX: DEPTH_COEFFICIENTS.bg, depthY: DEPTH_COEFFICIENTS.bg },
    { el: hoardingLayer, depthX: DEPTH_COEFFICIENTS.mid1, depthY: DEPTH_COEFFICIENTS.mid1 },
    { el: nameLayer, depthX: DEPTH_COEFFICIENTS.mid1 * 1.15, depthY: DEPTH_COEFFICIENTS.mid1 },
    { el: bioLayer, depthX: DEPTH_COEFFICIENTS.mid2 * 1.4, depthY: DEPTH_COEFFICIENTS.mid2 * 1.4 },
    { el: portraitLayer, depthX: DEPTH_COEFFICIENTS.near, depthY: DEPTH_COEFFICIENTS.near },
    ...(fgDepthLayer
      ? [
          {
            el: fgDepthLayer,
            depthX: DEPTH_COEFFICIENTS.near * 1.45,
            depthY: DEPTH_COEFFICIENTS.near * 1.45,
          },
        ]
      : []),
  ];

  const stopMouse = initMouseParallax(depthLayers);
  const stopTilt = initTiltParallax(depthLayers);
  const stopDrag = initDragParallax(depthLayers);

  let cleanupPerspective: (() => void) | null = null;
  if (r1 && !prefersReducedMotion() && typeof window !== 'undefined') {
    const onMove = (e: PointerEvent): void => {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      const nx = (e.clientX / w - 0.5) * 2;
      const ny = (e.clientY / h - 0.5) * 2;
      stage.style.transform = `perspective(1200px) rotateY(${(nx * 2.2).toFixed(2)}deg) rotateX(${(-ny * 1.6).toFixed(2)}deg)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    cleanupPerspective = () => {
      window.removeEventListener('pointermove', onMove);
      stage.style.transform = '';
    };
  }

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
      cleanupPerspective?.();
      glintTween?.scrollTrigger?.kill();
      glintTween?.kill();
      ScrollTrigger.refresh();
      section.remove();
    },
  };
}
