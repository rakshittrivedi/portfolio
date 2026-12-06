import urbaniqJson from '../../../../content/architectures/urbaniq.json';
import { parseArchData, type ArchData } from '../../../lib/content';
import { mountArchDiagram } from '../../ArchDiagram/ArchDiagram';
import type { ProjectPanelSlots } from './NeuroSpeakPanel';

// TODO: confirm scoring factors and weights (C-05, C-06)

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface UrbanZone {
  id: string;
  name: string;
  x: number;
  y: number;
  within3Km: boolean;
  factors: [number, number, number];
}

export const SAMPLE_URBAN_ZONES: readonly UrbanZone[] = [
  { id: 'Z1', name: 'Zone A — Ward 4', x: 64, y: 42, within3Km: true, factors: [82, 50, 40] },
  { id: 'Z2', name: 'Zone B — Ridge', x: 138, y: 42, within3Km: false, factors: [78, 86, 64] },
  { id: 'Z3', name: 'Zone C — East Basin', x: 212, y: 42, within3Km: false, factors: [62, 74, 92] },
  { id: 'Z4', name: 'Zone D — South Mill', x: 101, y: 92, within3Km: true, factors: [90, 45, 55] },
  {
    id: 'Z5',
    name: 'Zone E — Outer North',
    x: 175,
    y: 92,
    within3Km: false,
    factors: [88, 60, 72],
  },
];

/**
 * Ranks zones deterministically from weighted concept factors and optional 3 km filter.
 */
export function rankUrbanZones(
  zones: readonly UrbanZone[],
  weights: readonly [number, number, number],
  filterWithin3Km: boolean,
): Array<{ zone: UrbanZone; score: number }> {
  const sumW = Math.max(1, weights[0] + weights[1] + weights[2]);
  return zones
    .filter((z) => !(filterWithin3Km && z.within3Km))
    .map((zone) => {
      const score = Math.round(
        (zone.factors[0] * weights[0] +
          zone.factors[1] * weights[1] +
          zone.factors[2] * weights[2]) /
          sumW,
      );
      return { zone, score };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Renders M6-T03 UrbanIQ panel with 3 km hospital coverage filter hex grid,
 * 3 placeholder weighted factor sliders, and concept-labelled ranked zones.
 */
export function renderUrbanIQPanel(slots: ProjectPanelSlots, overrideData?: ArchData): () => void {
  const data = overrideData ?? parseArchData(urbaniqJson);

  slots.noticeEl.replaceChildren();
  slots.diagramEl.replaceChildren();
  slots.controlsEl.replaceChildren();

  const narration = document.createElement('p');
  narration.className = 'arch-panel__narration';
  narration.textContent = data.meta.narration;
  slots.diagramEl.appendChild(narration);

  const diagramHost = document.createElement('div');
  slots.diagramEl.appendChild(diagramHost);
  const diagram = mountArchDiagram(diagramHost, {
    nodes: data.nodes,
    edges: data.edges,
    animateFlow: true,
    noiseCleanToggle: false,
  });

  let filterOn = false;
  const weights: [number, number, number] = [50, 50, 50];

  const box = document.createElement('div');
  box.className = 'arch-subcard';
  box.style.display = 'grid';
  box.style.gridTemplateColumns = 'minmax(0, 1fr) minmax(0, 1.15fr)';
  box.style.gap = '0.9rem';

  const hexSvg = document.createElementNS(SVG_NS, 'svg');
  hexSvg.setAttribute('viewBox', '0 0 280 132');
  hexSvg.style.width = '100%';
  hexSvg.setAttribute('aria-label', 'Concept candidate city hexagon zones and hospital coverage');

  const hexPolygons = new Map<string, SVGPolygonElement>();
  const makeHexPoints = (cx: number, cy: number, r = 24): string => {
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i - Math.PI / 6;
      pts.push(`${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  for (const z of SAMPLE_URBAN_ZONES) {
    const poly = document.createElementNS(SVG_NS, 'polygon');
    poly.setAttribute('points', makeHexPoints(z.x, z.y));
    poly.setAttribute('fill', 'rgba(95, 230, 255, 0.14)');
    poly.setAttribute('stroke', 'rgba(240, 196, 138, 0.55)');
    poly.setAttribute('stroke-width', '1.3');
    poly.dataset.zoneId = z.id;
    hexSvg.appendChild(poly);
    hexPolygons.set(z.id, poly);

    const txt = document.createElementNS(SVG_NS, 'text');
    txt.setAttribute('x', String(z.x));
    txt.setAttribute('y', String(z.y + 4));
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('fill', '#eef2f4');
    txt.setAttribute('font-size', '10');
    txt.setAttribute('font-family', 'var(--font-mono)');
    txt.textContent = z.id;
    hexSvg.appendChild(txt);
  }

  // Marked existing hospital indicator + 3km ring
  const hospCircle = document.createElementNS(SVG_NS, 'circle');
  hospCircle.setAttribute('cx', '82');
  hospCircle.setAttribute('cy', '66');
  hospCircle.setAttribute('r', '44');
  hospCircle.setAttribute('fill', 'none');
  hospCircle.setAttribute('stroke', 'var(--color-signal-red)');
  hospCircle.setAttribute('stroke-dasharray', '4 3');
  hospCircle.setAttribute('stroke-width', '1.2');
  const hospDot = document.createElementNS(SVG_NS, 'circle');
  hospDot.setAttribute('cx', '82');
  hospDot.setAttribute('cy', '66');
  hospDot.setAttribute('r', '4.5');
  hospDot.setAttribute('fill', 'var(--color-signal-red)');
  hexSvg.append(hospCircle, hospDot);

  const rightCol = document.createElement('div');
  rightCol.style.display = 'flex';
  rightCol.style.flexDirection = 'column';
  rightCol.style.gap = '0.5rem';

  const filterBtn = document.createElement('button');
  filterBtn.type = 'button';
  filterBtn.className = 'arch-btn';
  filterBtn.setAttribute('aria-pressed', 'false');
  filterBtn.textContent = 'Run 3 km coverage filter';

  const listEl = document.createElement('ol');
  listEl.className = 'arch-facts__list';

  const refresh = (): void => {
    for (const z of SAMPLE_URBAN_ZONES) {
      const poly = hexPolygons.get(z.id);
      if (poly) {
        poly.style.opacity = filterOn && z.within3Km ? '0.2' : '1';
      }
    }
    const ranked = rankUrbanZones(SAMPLE_URBAN_ZONES, weights, filterOn);
    listEl.replaceChildren(
      ...ranked.map(({ zone, score }) => {
        const li = document.createElement('li');
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.fontFamily = 'var(--font-mono)';
        li.style.fontSize = '0.72rem';
        li.innerHTML = '';
        const nameSpan = document.createElement('span');
        nameSpan.textContent = zone.name;
        const scoreBadge = document.createElement('span');
        scoreBadge.className = 'arch-concept-tag';
        scoreBadge.textContent = `${score} · concept`;
        li.append(nameSpan, scoreBadge);
        return li;
      }),
    );
  };

  filterBtn.addEventListener('click', () => {
    filterOn = !filterOn;
    filterBtn.setAttribute('aria-pressed', String(filterOn));
    refresh();
  });

  const slidersRow = document.createElement('div');
  slidersRow.className = 'arch-controls-row';
  (['Factor A (concept)', 'Factor B (concept)', 'Factor C (concept)'] as const).forEach(
    (lbl, idx) => {
      const wrap = document.createElement('label');
      wrap.className = 'arch-slider-group';
      const s = document.createElement('span');
      s.textContent = lbl;
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = '0';
      inp.max = '100';
      inp.value = '50';
      inp.addEventListener('input', () => {
        weights[idx] = Number(inp.value);
        refresh();
      });
      wrap.append(s, inp);
      slidersRow.appendChild(wrap);
    },
  );

  rightCol.append(filterBtn, listEl);
  box.append(hexSvg, rightCol);
  refresh();

  slots.controlsEl.append(box, slidersRow);

  return () => {
    diagram.destroy();
  };
}
