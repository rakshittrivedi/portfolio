import type { ArchEdge, ArchNode, ArchNodeKind } from '../../lib/content';
import { gsap } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import './archdiagram.css';

const SVG_NS = 'http://www.w3.org/2000/svg';
const VIEW_W = 1080;
const VIEW_H = 380;
const NODE_W = 152;
const NODE_H = 74;

const KIND_ACCENT: Record<ArchNodeKind, string> = {
  source: 'var(--color-signal-green)',
  process: 'var(--color-led-amber)',
  output: 'var(--color-station-yellow)',
  store: '#4a90d9',
};

export interface ArchDiagramProps {
  nodes: readonly ArchNode[];
  edges: readonly ArchEdge[];
  activeParadigm?: string;
  animateFlow: boolean;
  noiseCleanToggle: boolean;
  highlightedEdgePairs?: ReadonlyArray<readonly [string, string]>;
  nodeTooltipLookup?: Readonly<Record<string, string>>;
  onNoiseCleanChange?: (cleanMode: boolean) => void;
}

export interface ArchDiagramHandle {
  element: HTMLElement;
  setNoiseLevel: (level: number) => void;
  highlightPath: (nodeSequence: readonly string[], totalMs?: number) => Promise<void>;
  setHighlightedEdges: (pairs: ReadonlyArray<readonly [string, string]>) => void;
  setAnimateFlow: (enabled: boolean) => void;
  destroy: () => void;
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

/**
 * Resolves pixel anchor coordinates for normalized `0..1` diagram coordinates.
 */
export function resolveNodeCoords(node: ArchNode): {
  cx: number;
  cy: number;
  x: number;
  y: number;
} {
  const padX = NODE_W * 0.56;
  const padY = NODE_H * 0.65;
  const cx = padX + Math.max(0, Math.min(1, node.x)) * (VIEW_W - padX * 2);
  const cy = padY + Math.max(0, Math.min(1, node.y)) * (VIEW_H - padY * 2);
  return {
    cx,
    cy,
    x: cx - NODE_W / 2,
    y: cy - NODE_H / 2,
  };
}

function wrapLabelLines(label: string, maxChars = 17): string[] {
  const words = label.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 2);
}

function buildCurvePath(from: ArchNode, to: ArchNode): { d: string; mx: number; my: number } {
  const a = resolveNodeCoords(from);
  const b = resolveNodeCoords(to);
  const goingRight = b.cx >= a.cx;
  const sx = goingRight ? a.x + NODE_W : a.x;
  const sy = a.cy;
  const tx = goingRight ? b.x : b.x + NODE_W;
  const ty = b.cy;
  const dx = Math.abs(tx - sx) * 0.45;
  const c1x = goingRight ? sx + dx : sx - dx;
  const c2x = goingRight ? tx - dx : tx + dx;
  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${sy.toFixed(1)}, ${c2x.toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`,
    mx: (sx + tx) / 2,
    my: (sy + ty) / 2 - 8,
  };
}

function buildWavePath(noiseLevel: number): string {
  const amp = 1.2 + (Math.max(0, Math.min(100, noiseLevel)) / 100) * 4.2;
  const pts: string[] = [];
  for (let i = 0; i <= 14; i++) {
    const x = 22 + i * 8.2;
    const wave =
      noiseLevel > 25
        ? (i % 2 === 0 ? -amp : amp) * (0.65 + (i % 3) * 0.14)
        : Math.sin(i * 0.9) * 1.8;
    const y = 60 + wave;
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Mounts the shared interactive SVG architecture diagram component from `design.md § 7`.
 */
export function mountArchDiagram(
  container: HTMLElement,
  props: ArchDiagramProps,
): ArchDiagramHandle {
  const root = document.createElement('div');
  root.className = 'arch-diagram';
  if (props.activeParadigm) {
    root.dataset.paradigm = props.activeParadigm;
  }

  const toolbar = document.createElement('div');
  toolbar.className = 'arch-diagram__toolbar';

  const legend = document.createElement('div');
  legend.className = 'arch-diagram__legend';
  const kinds: Array<[ArchNodeKind, string]> = [
    ['source', 'Input'],
    ['process', 'Process'],
    ['output', 'Output'],
    ['store', 'Store'],
  ];
  for (const [kind, title] of kinds) {
    const item = document.createElement('span');
    item.className = 'arch-diagram__legend-item';
    const dot = document.createElement('span');
    dot.className = 'arch-diagram__legend-dot';
    dot.style.backgroundColor = KIND_ACCENT[kind];
    item.append(dot, document.createTextNode(title));
    legend.appendChild(item);
  }
  toolbar.appendChild(legend);

  let cleanMode = true;
  if (props.noiseCleanToggle) {
    const switchBtn = document.createElement('button');
    switchBtn.type = 'button';
    switchBtn.className = 'arch-diagram__switch';
    switchBtn.setAttribute('aria-pressed', 'true');
    switchBtn.textContent = 'Filter: Clean';
    switchBtn.addEventListener('click', () => {
      cleanMode = !cleanMode;
      switchBtn.setAttribute('aria-pressed', String(cleanMode));
      switchBtn.textContent = cleanMode ? 'Filter: Clean' : 'Filter: Raw';
      setNoiseLevel(cleanMode ? 8 : 72);
      props.onNoiseCleanChange?.(cleanMode);
    });
    toolbar.appendChild(switchBtn);
  }

  const svg = createSvgEl('svg', {
    class: 'arch-diagram__svg',
    viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
    role: 'img',
    'aria-label': 'Interactive system architecture diagram',
  });

  const defs = createSvgEl('defs', {});
  const marker = createSvgEl('marker', {
    id: 'arch-arrow',
    viewBox: '0 0 10 10',
    refX: '8',
    refY: '5',
    markerWidth: '5',
    markerHeight: '5',
    orient: 'auto-start-reverse',
  });
  marker.appendChild(
    createSvgEl('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: 'rgba(240,196,138,0.65)' }),
  );
  defs.appendChild(marker);
  svg.appendChild(defs);

  const nodeById = new Map<string, ArchNode>();
  for (const node of props.nodes) {
    nodeById.set(node.id, node);
  }

  const edgeLayer = createSvgEl('g', { class: 'arch-diagram__edges' });
  const flowLayer = createSvgEl('g', { class: 'arch-diagram__flows' });
  const nodeLayer = createSvgEl('g', { class: 'arch-diagram__nodes' });
  svg.append(edgeLayer, flowLayer, nodeLayer);

  const edgeEls = new Map<string, SVGPathElement>();
  const flowDots: SVGCircleElement[] = [];
  const flowTweens: gsap.core.Tween[] = [];
  const highlightTimers: number[] = [];

  const isPairHighlighted = (
    fromId: string,
    toId: string,
    pairs?: ReadonlyArray<readonly [string, string]>,
  ): boolean => Boolean(pairs?.some(([f, t]) => f === fromId && t === toId));

  let edgeIdx = 0;
  for (const edge of props.edges) {
    const fromNode = nodeById.get(edge.from);
    const toNode = nodeById.get(edge.to);
    if (!fromNode || !toNode) continue;

    const { d, mx, my } = buildCurvePath(fromNode, toNode);
    const pathId = `arch-edge-${edgeIdx}-${edge.from}-${edge.to}`;
    edgeIdx++;

    const pathEl = createSvgEl('path', {
      id: pathId,
      class: 'arch-diagram__edge-path',
      d,
      'marker-end': 'url(#arch-arrow)',
      'data-from': edge.from,
      'data-to': edge.to,
    });
    if (isPairHighlighted(edge.from, edge.to, props.highlightedEdgePairs)) {
      pathEl.dataset.highlighted = 'true';
    }
    edgeLayer.appendChild(pathEl);
    edgeEls.set(`${edge.from}->${edge.to}`, pathEl);

    if (edge.label) {
      const lbl = createSvgEl('text', {
        class: 'arch-diagram__edge-label',
        x: mx.toFixed(1),
        y: my.toFixed(1),
      });
      lbl.textContent = edge.label;
      edgeLayer.appendChild(lbl);
    }

    if (edge.animated) {
      const dot = createSvgEl('circle', {
        class: 'arch-diagram__flow-dot',
        r: '3.6',
        cx: '0',
        cy: '0',
      });
      flowLayer.appendChild(dot);
      flowDots.push(dot);
    }
  }

  let flowActive = props.animateFlow;
  const startOrStopFlows = (enabled: boolean): void => {
    flowActive = enabled;
    for (const tw of flowTweens.splice(0)) {
      tw.kill();
    }
    const shouldAnimate = flowActive && !prefersReducedMotion();
    const paths = Array.from(edgeEls.values());

    flowDots.forEach((dot, idx) => {
      dot.style.display = shouldAnimate ? '' : 'none';
      if (!shouldAnimate) return;
      const targetPath = paths[idx];
      if (!targetPath) return;
      try {
        const tween = gsap.to(dot, {
          duration: 1.9 + (idx % 3) * 0.35,
          repeat: -1,
          ease: 'none',
          motionPath: {
            path: targetPath,
            align: targetPath,
            alignOrigin: [0.5, 0.5],
          },
        });
        flowTweens.push(tween);
      } catch {
        dot.style.display = 'none';
      }
    });
  };

  startOrStopFlows(flowActive);

  // Detail card at bottom of diagram
  const detailBox = document.createElement('div');
  detailBox.className = 'arch-diagram__detail';
  detailBox.hidden = true;

  const detailHead = document.createElement('div');
  detailHead.className = 'arch-diagram__detail-head';
  const detailTitle = document.createElement('h4');
  detailTitle.className = 'arch-diagram__detail-title';
  const detailClose = document.createElement('button');
  detailClose.type = 'button';
  detailClose.className = 'arch-diagram__detail-close';
  detailClose.setAttribute('aria-label', 'Close node detail');
  detailClose.textContent = 'Close';
  detailHead.append(detailTitle, detailClose);

  const detailBody = document.createElement('p');
  detailBody.className = 'arch-diagram__detail-body';
  detailBox.append(detailHead, detailBody);

  const tooltip = document.createElement('div');
  tooltip.className = 'arch-diagram__tooltip';
  tooltip.dataset.visible = 'false';

  const nodeGroups = new Map<string, SVGGElement>();
  let waveTracePath: SVGPathElement | null = null;

  const clearActiveNodes = (): void => {
    for (const g of nodeGroups.values()) {
      delete g.dataset.active;
    }
  };

  detailClose.addEventListener('click', () => {
    detailBox.hidden = true;
    clearActiveNodes();
  });

  const openNodeDetail = (node: ArchNode, groupEl: SVGGElement): void => {
    clearActiveNodes();
    groupEl.dataset.active = 'true';
    const conceptSuffix = node.concept ? ' · CONCEPT' : '';
    detailTitle.textContent = `${node.label} (${node.kind.toUpperCase()}${conceptSuffix})`;
    detailBody.textContent = node.detail;
    detailBox.hidden = false;
  };

  for (const node of props.nodes) {
    const coords = resolveNodeCoords(node);
    const g = createSvgEl('g', {
      class: 'arch-diagram__node',
      transform: `translate(${coords.x.toFixed(1)}, ${coords.y.toFixed(1)})`,
      role: 'button',
      tabindex: '0',
      'aria-label': `Inspect ${node.label} (${node.kind})`,
      'data-node-id': node.id,
      'data-kind': node.kind,
    });
    g.style.setProperty('--node-accent', KIND_ACCENT[node.kind]);

    const rect = createSvgEl('rect', {
      class: 'arch-diagram__node-rect',
      x: '0',
      y: '0',
      width: String(NODE_W),
      height: String(NODE_H),
    });
    g.appendChild(rect);

    const lines = wrapLabelLines(node.label);
    const labelText = createSvgEl('text', {
      class: 'arch-diagram__node-label',
      x: String(NODE_W / 2),
      y: node.id === 'conditioning' ? '24' : lines.length > 1 ? '31' : '41',
    });
    lines.forEach((line, idx) => {
      const span = createSvgEl('tspan', {
        x: String(NODE_W / 2),
        dy: idx === 0 ? '0' : '16',
      });
      span.textContent = line;
      labelText.appendChild(span);
    });
    g.appendChild(labelText);

    if (node.id === 'conditioning') {
      waveTracePath = createSvgEl('path', {
        d: buildWavePath(10),
        fill: 'none',
        stroke: 'var(--color-led-amber)',
        'stroke-width': '1.2',
        opacity: '0.85',
      });
      g.appendChild(waveTracePath);
    }

    if (node.concept) {
      const badge = createSvgEl('rect', {
        class: 'arch-diagram__concept-pill',
        x: String(NODE_W - 78),
        y: '-11',
        width: '74',
        height: '20',
        rx: '10',
      });
      const badgeTxt = createSvgEl('text', {
        class: 'arch-diagram__concept-text',
        x: String(NODE_W - 41),
        y: '3',
      });
      badgeTxt.textContent = 'CONCEPT';
      g.append(badge, badgeTxt);
    }

    g.addEventListener('click', () => {
      openNodeDetail(node, g);
    });
    g.addEventListener('keydown', (ev: KeyboardEvent) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openNodeDetail(node, g);
      }
    });

    const tipText = props.nodeTooltipLookup?.[node.id];
    if (tipText) {
      const showTip = (): void => {
        tooltip.textContent = tipText;
        tooltip.style.left = `${((coords.cx / VIEW_W) * 100).toFixed(1)}%`;
        tooltip.style.top = `${Math.max(4, (coords.y / VIEW_H) * 100 - 10).toFixed(1)}%`;
        tooltip.style.transform = 'translateX(-50%)';
        tooltip.dataset.visible = 'true';
      };
      const hideTip = (): void => {
        tooltip.dataset.visible = 'false';
      };
      g.addEventListener('mouseenter', showTip);
      g.addEventListener('focus', showTip);
      g.addEventListener('mouseleave', hideTip);
      g.addEventListener('blur', hideTip);
    }

    nodeGroups.set(node.id, g);
    nodeLayer.appendChild(g);
  }

  root.append(toolbar, svg, tooltip, detailBox);
  container.appendChild(root);

  const setNoiseLevel = (level: number): void => {
    if (waveTracePath) {
      waveTracePath.setAttribute('d', buildWavePath(level));
    }
  };

  const setHighlightedEdges = (pairs: ReadonlyArray<readonly [string, string]>): void => {
    for (const [key, pathEl] of edgeEls.entries()) {
      const [fromId = '', toId = ''] = key.split('->');
      if (isPairHighlighted(fromId, toId, pairs)) {
        pathEl.dataset.highlighted = 'true';
      } else {
        delete pathEl.dataset.highlighted;
      }
    }
  };

  const highlightPath = async (nodeSequence: readonly string[], totalMs = 1200): Promise<void> => {
    for (const g of nodeGroups.values()) {
      delete g.dataset.cascade;
    }
    const stepMs = Math.max(80, Math.round(totalMs / Math.max(1, nodeSequence.length)));

    for (let i = 0; i < nodeSequence.length; i++) {
      const nodeId = nodeSequence[i]!;
      const nextId = nodeSequence[i + 1];
      const timer = window.setTimeout(() => {
        const g = nodeGroups.get(nodeId);
        if (g) g.dataset.cascade = 'true';
        if (nextId) {
          const edgeEl = edgeEls.get(`${nodeId}->${nextId}`);
          if (edgeEl) edgeEl.dataset.highlighted = 'true';
        }
      }, i * stepMs);
      highlightTimers.push(timer);
    }

    await new Promise<void>((resolve) => {
      const clearTimer = window.setTimeout(() => {
        for (const g of nodeGroups.values()) {
          delete g.dataset.cascade;
        }
        resolve();
      }, totalMs + 250);
      highlightTimers.push(clearTimer);
    });
  };

  return {
    element: root,
    setNoiseLevel,
    highlightPath,
    setHighlightedEdges,
    setAnimateFlow: startOrStopFlows,
    destroy() {
      for (const timer of highlightTimers) {
        window.clearTimeout(timer);
      }
      for (const tw of flowTweens) {
        tw.kill();
      }
      root.remove();
    },
  };
}
