import stockJson from '../../../../content/architectures/stock.json';
import { parseArchData, type ArchData } from '../../../lib/content';
import { mountArchDiagram } from '../../ArchDiagram/ArchDiagram';
import type { ProjectPanelSlots } from './NeuroSpeakPanel';

// TODO: confirm model type and features (C-01, C-02 in LAUNCH-CHECKLIST)
const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Renders M6-T01 Stock Return Predictor panel with prominent core NumPy note
 * and a clearly labelled "concept / illustrative data" placeholder chart.
 */
export function renderStockPanel(slots: ProjectPanelSlots, overrideData?: ArchData): () => void {
  const data = overrideData ?? parseArchData(stockJson);

  slots.noticeEl.replaceChildren();
  slots.diagramEl.replaceChildren();
  slots.controlsEl.replaceChildren();

  const numpyNote = document.createElement('div');
  numpyNote.className = 'arch-notice-box';
  numpyNote.setAttribute('role', 'note');
  numpyNote.textContent =
    'Model written from scratch in NumPy — no scikit-learn in the core pipeline.';
  slots.noticeEl.appendChild(numpyNote);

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

  // Concept illustrative chart box
  const chartBox = document.createElement('div');
  chartBox.className = 'arch-subcard';

  const chartHead = document.createElement('div');
  chartHead.style.display = 'flex';
  chartHead.style.justifyContent = 'space-between';
  chartHead.style.alignItems = 'center';
  chartHead.style.marginBottom = '0.45rem';

  const chartTitle = document.createElement('span');
  chartTitle.className = 'arch-facts__label';
  chartTitle.textContent = 'Walk-forward illustration';

  const badge = document.createElement('span');
  badge.className = 'arch-concept-tag';
  badge.textContent = 'concept / illustrative data';
  chartHead.append(chartTitle, badge);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 420 96');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.setAttribute('aria-label', 'Illustrative concept walk-forward return curve');

  const grid = document.createElementNS(SVG_NS, 'path');
  grid.setAttribute('d', 'M 10 24 H 410 M 10 48 H 410 M 10 72 H 410');
  grid.setAttribute('stroke', 'rgba(238, 242, 244, 0.08)');
  grid.setAttribute('stroke-width', '1');

  const curve = document.createElementNS(SVG_NS, 'path');
  curve.setAttribute('d', 'M 12 72 Q 80 68 130 52 T 240 44 T 330 28 T 408 18');
  curve.setAttribute('fill', 'none');
  curve.setAttribute('stroke', 'var(--color-station-yellow)');
  curve.setAttribute('stroke-width', '2.2');

  svg.append(grid, curve);
  chartBox.append(chartHead, svg);
  slots.controlsEl.appendChild(chartBox);

  return () => {
    diagram.destroy();
  };
}
