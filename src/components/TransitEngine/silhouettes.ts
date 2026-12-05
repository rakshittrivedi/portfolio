import { gsap } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { DEPTH_COEFFICIENTS } from '../../lib/tokens';
import './silhouettes.css';

const SVG_NS = 'http://www.w3.org/2000/svg';
const VIEWBOX_WIDTH = 2880;
const FAR_HEIGHT = 480;
const MID_HEIGHT = 360;
const NEAR_HEIGHT = 200;

export type SilhouetteLayerName = 'far' | 'mid' | 'near';

export interface SilhouetteLayerSpec {
  name: SilhouetteLayerName;
  depth: number;
  depthCssVar: string;
  zIndex: number;
  viewBox: string;
}

export const SILHOUETTE_SPECS: readonly SilhouetteLayerSpec[] = [
  {
    name: 'far',
    depth: DEPTH_COEFFICIENTS.bg,
    depthCssVar: '--depth-bg',
    zIndex: 1,
    viewBox: `0 0 ${VIEWBOX_WIDTH} ${FAR_HEIGHT}`,
  },
  {
    name: 'mid',
    depth: DEPTH_COEFFICIENTS.mid2,
    depthCssVar: '--depth-mid2',
    zIndex: 2,
    viewBox: `0 0 ${VIEWBOX_WIDTH} ${MID_HEIGHT}`,
  },
  {
    name: 'near',
    depth: DEPTH_COEFFICIENTS.near,
    depthCssVar: '--depth-near',
    zIndex: 3,
    viewBox: `0 0 ${VIEWBOX_WIDTH} ${NEAR_HEIGHT}`,
  },
];

/**
 * Computes horizontal translation percentage at a given scroll progress (0..1)
 * proportional to the layer's depth coefficient while staying within the 150% SVG overscan.
 */
export function computeSilhouetteShiftPercent(depth: number, progress: number): number {
  const clamped = Math.max(0, Math.min(1, progress));
  const maxOverscanShift = 30;
  const scale = depth / DEPTH_COEFFICIENTS.near;
  return -(clamped * maxOverscanShift * scale);
}

function createSvgElement<K extends keyof SVGElementTagNameMap>(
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
 * Single continuous SVG path: rolling Aravalli-inspired ridges merging into city rooftops,
 * domes, and a distant signal mast.
 */
export function buildFarPathData(): string {
  return [
    'M 0 360',
    'C 160 310, 290 250, 460 270',
    'C 620 290, 740 215, 910 235',
    'C 1040 250, 1130 305, 1240 295',
    'L 1265 295 L 1265 230 L 1315 230 L 1315 265 L 1345 265 L 1345 205 L 1395 205 L 1395 255',
    'L 1430 255 L 1430 185 L 1465 185 L 1465 170 L 1475 170 L 1475 185 L 1510 185 L 1510 245',
    'C 1550 245, 1565 215, 1605 215',
    'C 1645 215, 1660 245, 1695 245',
    'L 1720 245 L 1720 198 L 1775 198 L 1775 262 L 1825 262 L 1825 222 L 1875 222 L 1875 278',
    'C 1990 272, 2120 225, 2290 248',
    'C 2450 268, 2590 215, 2740 255',
    'L 2880 285',
    `L ${VIEWBOX_WIDTH} ${FAR_HEIGHT}`,
    `L 0 ${FAR_HEIGHT}`,
    'Z',
  ].join(' ');
}

function buildMidTreeAndEmbankmentPath(): string {
  const parts: string[] = ['M 0 318'];
  const treeClusters = [
    { x: 140, w: 120, h: 95 },
    { x: 460, w: 150, h: 112 },
    { x: 890, w: 130, h: 88 },
    { x: 1320, w: 165, h: 118 },
    { x: 1780, w: 135, h: 92 },
    { x: 2210, w: 160, h: 108 },
    { x: 2630, w: 140, h: 96 },
  ];

  for (const cluster of treeClusters) {
    const startX = cluster.x;
    const midX = cluster.x + cluster.w * 0.5;
    const endX = cluster.x + cluster.w;
    const peakY = 314 - cluster.h;
    parts.push(
      `L ${startX} 314`,
      `C ${startX + 14} ${314 - cluster.h * 0.65}, ${midX - 28} ${peakY}, ${midX} ${peakY}`,
      `C ${midX + 30} ${peakY + 6}, ${endX - 10} ${314 - cluster.h * 0.55}, ${endX} 314`,
    );
  }

  parts.push(
    `L ${VIEWBOX_WIDTH} 316`,
    `L ${VIEWBOX_WIDTH} ${MID_HEIGHT}`,
    `L 0 ${MID_HEIGHT}`,
    'Z',
  );
  return parts.join(' ');
}

function buildMidTelegraphPath(): string {
  const poleSpacing = 360;
  const commands: string[] = [];
  const polePositions: number[] = [];

  for (let x = 180; x < VIEWBOX_WIDTH; x += poleSpacing) {
    polePositions.push(x);
    // Vertical mast + upper and lower cross-arms
    commands.push(
      `M ${x} 320 L ${x} 86`,
      `M ${x - 24} 102 L ${x + 24} 102`,
      `M ${x - 18} 126 L ${x + 18} 126`,
    );
  }

  // Catenary telegraph wires between consecutive poles
  for (let i = 0; i < polePositions.length - 1; i++) {
    const x1 = polePositions[i];
    const x2 = polePositions[i + 1];
    if (x1 === undefined || x2 === undefined) {
      continue;
    }
    const midX = (x1 + x2) / 2;
    commands.push(`M ${x1 + 22} 102 Q ${midX} 138 ${x2 - 22} 102`);
    commands.push(`M ${x1 - 22} 102 Q ${midX} 146 ${x2 + 22} 102`);
    commands.push(`M ${x1 + 16} 126 Q ${midX} 162 ${x2 - 16} 126`);
  }

  return commands.join(' ');
}

function buildNearFencePath(): string {
  const postStep = 90;
  const commands: string[] = [
    // Continuous top & middle guard rails + ballast ground strip
    `M 0 92 L ${VIEWBOX_WIDTH} 92`,
    `M 0 134 L ${VIEWBOX_WIDTH} 134`,
  ];

  for (let x = 30; x < VIEWBOX_WIDTH; x += postStep) {
    commands.push(`M ${x} 76 L ${x} 178`);
    if (x + postStep < VIEWBOX_WIDTH && (x / postStep) % 2 < 1) {
      commands.push(`M ${x} 92 L ${x + postStep} 134`);
    }
  }

  return commands.join(' ');
}

function createSilhouetteSvg(spec: SilhouetteLayerSpec): SVGSVGElement {
  const svg = createSvgElement('svg', {
    class: `transit-silhouette-layer transit-silhouette-layer--${spec.name}`,
    viewBox: spec.viewBox,
    preserveAspectRatio: 'none',
    'data-layer': spec.name,
    'data-depth': String(spec.depth),
    'aria-hidden': 'true',
  });
  svg.style.zIndex = String(spec.zIndex);
  svg.style.setProperty('--layer-depth', `var(${spec.depthCssVar})`);

  if (spec.name === 'far') {
    svg.appendChild(
      createSvgElement('path', {
        d: buildFarPathData(),
        fill: '#1a2535',
        stroke: 'rgba(255, 255, 255, 0.6)',
        'stroke-width': '1.5',
        'vector-effect': 'non-scaling-stroke',
      }),
    );
  } else if (spec.name === 'mid') {
    svg.appendChild(
      createSvgElement('path', {
        d: buildMidTreeAndEmbankmentPath(),
        fill: '#111824',
        stroke: 'rgba(255, 255, 255, 0.4)',
        'stroke-width': '1.2',
        'vector-effect': 'non-scaling-stroke',
      }),
    );
    svg.appendChild(
      createSvgElement('path', {
        d: buildMidTelegraphPath(),
        fill: 'none',
        stroke: 'rgba(255, 255, 255, 0.55)',
        'stroke-width': '1.6',
        'stroke-linecap': 'round',
        'vector-effect': 'non-scaling-stroke',
      }),
    );
  } else {
    svg.appendChild(
      createSvgElement('path', {
        d: `M 0 174 L ${VIEWBOX_WIDTH} 174 L ${VIEWBOX_WIDTH} ${NEAR_HEIGHT} L 0 ${NEAR_HEIGHT} Z`,
        fill: '#080c12',
      }),
    );
    svg.appendChild(
      createSvgElement('path', {
        d: buildNearFencePath(),
        fill: 'none',
        stroke: 'rgba(255, 255, 255, 0.45)',
        'stroke-width': '2',
        'stroke-linecap': 'square',
        'vector-effect': 'non-scaling-stroke',
      }),
    );
  }

  return svg;
}

export interface SilhouettesHandle {
  element: HTMLElement;
  layers: Record<SilhouetteLayerName, SVGSVGElement>;
  setProgress: (progress: number) => void;
  destroy: () => void;
}

/**
 * Mounts the three procedural SVG silhouette layers (far, mid, near) with
 * token-driven scroll parallax scrub.
 */
export function mountSilhouettes(
  container: HTMLElement,
  scrollTriggerTarget?: HTMLElement,
): SilhouettesHandle {
  const wrapper = document.createElement('div');
  wrapper.className = 'transit-silhouettes';
  wrapper.setAttribute('aria-hidden', 'true');

  const layerEntries = SILHOUETTE_SPECS.map((spec) => {
    const svg = createSilhouetteSvg(spec);
    wrapper.appendChild(svg);
    return { spec, svg };
  });

  container.appendChild(wrapper);

  const layers: Record<SilhouetteLayerName, SVGSVGElement> = {
    far: layerEntries[0]!.svg,
    mid: layerEntries[1]!.svg,
    near: layerEntries[2]!.svg,
  };

  const applyProgress = (progress: number): void => {
    if (prefersReducedMotion()) {
      for (const { svg } of layerEntries) {
        gsap.set(svg, { xPercent: 0 });
      }
      return;
    }

    for (const { spec, svg } of layerEntries) {
      gsap.set(svg, { xPercent: computeSilhouetteShiftPercent(spec.depth, progress) });
    }
  };

  const scrubTweens: gsap.core.Tween[] = [];
  if (scrollTriggerTarget && !prefersReducedMotion()) {
    for (const { spec, svg } of layerEntries) {
      const tween = gsap.to(svg, {
        xPercent: computeSilhouetteShiftPercent(spec.depth, 1),
        ease: 'none',
        scrollTrigger: {
          trigger: scrollTriggerTarget,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
        },
      });
      scrubTweens.push(tween);
    }
  }

  return {
    element: wrapper,
    layers,
    setProgress: applyProgress,
    destroy() {
      for (const tween of scrubTweens) {
        tween.scrollTrigger?.kill();
        tween.kill();
      }
      wrapper.remove();
    },
  };
}
