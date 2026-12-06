import geoaiJson from '../../../../content/architectures/geoai.json';
import { parseArchData, type ArchData } from '../../../lib/content';
import { mountArchDiagram } from '../../ArchDiagram/ArchDiagram';
import type { ProjectPanelSlots } from './NeuroSpeakPanel';

// TODO: confirm input data type and mapping method (C-07, C-08)

const SVG_NS = 'http://www.w3.org/2000/svg';

type AnomalyType = 'boundary' | 'size' | 'landuse';

const ANOMALY_TYPES: ReadonlyArray<{ id: AnomalyType; label: string; note: string }> = [
  {
    id: 'boundary',
    label: 'Boundary Mismatch',
    note: 'Detected fence contour diverges from recorded parcel line.',
  },
  {
    id: 'size',
    label: 'Size / Shape Mismatch',
    note: 'Measured polygon area/aspect departs from ledger record.',
  },
  {
    id: 'landuse',
    label: 'New Construction / Land-Use Change',
    note: 'Roof footprint appears inside previously agricultural boundary.',
  },
];

/**
 * Renders M6-T04 Geo AI panel with 3 selectable anomaly cards highlighting
 * synthetic cadastral map shapes and explicit concept labels.
 */
export function renderGeoAIPanel(slots: ProjectPanelSlots, overrideData?: ArchData): () => void {
  const data = overrideData ?? parseArchData(geoaiJson);

  slots.noticeEl.replaceChildren();
  slots.diagramEl.replaceChildren();
  slots.controlsEl.replaceChildren();

  const conceptNote = document.createElement('div');
  conceptNote.className = 'arch-notice-box';
  conceptNote.setAttribute('role', 'note');
  conceptNote.textContent =
    'Concept / synthetic parcel geometry — illustrative cadastral anomaly demo.';
  slots.noticeEl.appendChild(conceptNote);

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

  // Selector Cards + Synthetic Parcel SVG
  const box = document.createElement('div');
  box.className = 'arch-subcard';
  box.style.display = 'grid';
  box.style.gridTemplateColumns = 'minmax(0, 1fr) minmax(0, 1.15fr)';
  box.style.gap = '0.9rem';

  const cardCol = document.createElement('div');
  cardCol.style.display = 'flex';
  cardCol.style.flexDirection = 'column';
  cardCol.style.gap = '0.45rem';

  const mapSvg = document.createElementNS(SVG_NS, 'svg');
  mapSvg.setAttribute('viewBox', '0 0 280 130');
  mapSvg.style.width = '100%';
  mapSvg.setAttribute('aria-label', 'Synthetic cadastral parcel polygons illustration');

  const pBoundary = document.createElementNS(SVG_NS, 'polygon');
  pBoundary.setAttribute('points', '24,22 108,18 118,74 28,82');
  const pSize = document.createElementNS(SVG_NS, 'polygon');
  pSize.setAttribute('points', '130,20 205,28 196,86 128,76');
  const pLandUse = document.createElementNS(SVG_NS, 'polygon');
  pLandUse.setAttribute('points', '104,84 252,82 248,118 96,118');

  const parcels: Record<AnomalyType, SVGPolygonElement> = {
    boundary: pBoundary,
    size: pSize,
    landuse: pLandUse,
  };

  for (const poly of Object.values(parcels)) {
    poly.setAttribute('fill', 'rgba(95, 230, 255, 0.1)');
    poly.setAttribute('stroke', 'rgba(238, 242, 244, 0.35)');
    poly.setAttribute('stroke-width', '1.4');
    mapSvg.appendChild(poly);
  }

  let selected: AnomalyType = 'boundary';
  const buttons: HTMLButtonElement[] = [];

  const updateMapHighlight = (): void => {
    for (const [id, poly] of Object.entries(parcels) as Array<[AnomalyType, SVGPolygonElement]>) {
      const active = id === selected;
      poly.setAttribute('fill', active ? 'rgba(240, 196, 138, 0.32)' : 'rgba(95, 230, 255, 0.08)');
      poly.setAttribute(
        'stroke',
        active ? 'var(--color-station-yellow)' : 'rgba(238, 242, 244, 0.32)',
      );
      poly.setAttribute('stroke-width', active ? '2.4' : '1.2');
    }
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.anomalyId === selected));
    }
  };

  for (const item of ANOMALY_TYPES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'arch-chip';
    btn.style.textAlign = 'left';
    btn.dataset.anomalyId = item.id;
    btn.textContent = item.label;
    btn.title = item.note;
    btn.addEventListener('click', () => {
      selected = item.id;
      updateMapHighlight();
    });
    buttons.push(btn);
    cardCol.appendChild(btn);
  }

  updateMapHighlight();
  box.append(cardCol, mapSvg);
  slots.controlsEl.appendChild(box);

  return () => {
    diagram.destroy();
  };
}
