import eegJson from '../../../../content/architectures/eeg-rl.json';
import { parseArchData, type ArchData } from '../../../lib/content';
import { mountArchDiagram, type ArchDiagramHandle } from '../../ArchDiagram/ArchDiagram';
import type { ProjectPanelSlots } from './NeuroSpeakPanel';

export const EEG_BAND_POWERS =
  'Band powers: Delta (0.5–4 Hz) · Theta (4–8 Hz) · Alpha (8–13 Hz) · Beta (13–30 Hz) · Gamma (30–45 Hz)';

const SPLIT_DIAGRAM_DATA: Pick<ArchData, 'nodes' | 'edges'> = {
  nodes: [
    {
      id: 'all-subjects',
      label: 'All Subjects',
      x: 0.14,
      y: 0.5,
      kind: 'source',
      detail: 'Complete participant cohort grouped strictly by unique subject ID before any split.',
    },
    {
      id: 'train-subjects',
      label: 'Train Subjects',
      x: 0.62,
      y: 0.24,
      kind: 'process',
      detail: 'Scaler means, artifact thresholds, and RL exploration replay remain confined here.',
    },
    {
      id: 'test-subjects',
      label: 'Test Subjects',
      x: 0.62,
      y: 0.76,
      kind: 'output',
      detail: 'Unseen held-out individuals evaluated once without hyperparameter peeking.',
    },
  ],
  edges: [
    { from: 'all-subjects', to: 'train-subjects', animated: true, label: 'Disjoint train' },
    { from: 'all-subjects', to: 'test-subjects', animated: true, label: 'Zero overlap' },
  ],
};

/**
 * Renders the M5-T05 EEG-RL panel with Classical/Deep/RL paradigm switching,
 * Subject-Disjoint Leakage-Guard split view, band-power Hz tooltip, and mandatory disclaimer.
 */
export function renderEEGPanel(slots: ProjectPanelSlots, overrideData?: ArchData): () => void {
  const data = overrideData ?? parseArchData(eegJson);
  const paradigms = data.paradigms ?? [];
  let activeParadigmId = paradigms[0]?.id ?? 'classical';
  let leakageGuardOn = false;

  slots.noticeEl.replaceChildren();
  slots.diagramEl.replaceChildren();
  slots.controlsEl.replaceChildren();

  // Mandatory always-visible disclaimer above the diagram
  const disclaimer = document.createElement('div');
  disclaimer.className = 'arch-notice-box';
  disclaimer.setAttribute('role', 'note');
  disclaimer.textContent =
    data.meta.disclaimer ??
    'Engineering & methodology pipeline study. Zero fabricated benchmark accuracy claims.';
  slots.noticeEl.appendChild(disclaimer);

  const narration = document.createElement('p');
  narration.className = 'arch-panel__narration';
  narration.textContent = data.meta.narration;
  slots.diagramEl.appendChild(narration);

  const split = document.createElement('div');
  split.className = 'arch-panel__split';

  const diagramHost = document.createElement('div');
  const leakageHost = document.createElement('div');
  leakageHost.hidden = true;

  const diagramStack = document.createElement('div');
  diagramStack.style.display = 'flex';
  diagramStack.style.flexDirection = 'column';
  diagramStack.style.gap = '0.75rem';
  diagramStack.append(diagramHost, leakageHost);

  const sidebar = document.createElement('aside');
  sidebar.className = 'arch-facts';
  const sidebarTitle = document.createElement('h3');
  sidebarTitle.className = 'arch-facts__title';
  sidebarTitle.textContent = 'Engineering Rigour';

  const list = document.createElement('ul');
  list.className = 'arch-facts__list';
  const facts = data.meta.facts ?? {};
  const entries: Array<[string, string]> = [
    ['Automated test suite', `${facts.tests ?? 96} tests`],
    ['Test coverage', String(facts.coverage ?? '88%')],
    ['Split discipline', 'Subject-disjoint'],
  ];
  for (const [label, val] of entries) {
    const li = document.createElement('li');
    li.className = 'arch-facts__item';
    const k = document.createElement('span');
    k.className = 'arch-facts__label';
    k.textContent = label;
    const v = document.createElement('span');
    v.className = 'arch-facts__value';
    v.textContent = val;
    li.append(k, v);
    list.appendChild(li);
  }
  sidebar.append(sidebarTitle, list);
  split.append(diagramStack, sidebar);
  slots.diagramEl.appendChild(split);

  let activeDiagram: ArchDiagramHandle | null = null;
  let leakageDiagram: ArchDiagramHandle | null = null;

  const mountActiveParadigm = (): void => {
    activeDiagram?.destroy();
    diagramHost.replaceChildren();
    const chosen = paradigms.find((p) => p.id === activeParadigmId) ?? {
      id: activeParadigmId,
      label: activeParadigmId,
      nodes: data.nodes,
      edges: data.edges,
    };
    activeDiagram = mountArchDiagram(diagramHost, {
      nodes: chosen.nodes,
      edges: chosen.edges,
      activeParadigm: chosen.id,
      animateFlow: true,
      noiseCleanToggle: false,
      nodeTooltipLookup: {
        'spectral-features': EEG_BAND_POWERS,
      },
    });
  };

  mountActiveParadigm();

  // Controls: Paradigm switcher + Leakage-Guard toggle
  const controlsRow = document.createElement('div');
  controlsRow.className = 'arch-controls-row';

  const chipButtons: HTMLButtonElement[] = paradigms.map((p) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'arch-chip';
    chip.dataset.paradigmId = p.id;
    chip.setAttribute('aria-pressed', String(p.id === activeParadigmId));
    chip.textContent = p.label;
    chip.addEventListener('click', () => {
      activeParadigmId = p.id;
      for (const b of chipButtons) {
        b.setAttribute('aria-pressed', String(b.dataset.paradigmId === activeParadigmId));
      }
      mountActiveParadigm();
    });
    return chip;
  });

  const leakageBtn = document.createElement('button');
  leakageBtn.type = 'button';
  leakageBtn.className = 'arch-btn';
  leakageBtn.setAttribute('aria-pressed', 'false');
  leakageBtn.textContent = 'Leakage-Guard Split';
  leakageBtn.addEventListener('click', () => {
    leakageGuardOn = !leakageGuardOn;
    leakageBtn.setAttribute('aria-pressed', String(leakageGuardOn));
    leakageHost.hidden = !leakageGuardOn;
    if (leakageGuardOn && !leakageDiagram) {
      leakageDiagram = mountArchDiagram(leakageHost, {
        nodes: SPLIT_DIAGRAM_DATA.nodes,
        edges: SPLIT_DIAGRAM_DATA.edges,
        animateFlow: true,
        noiseCleanToggle: false,
      });
    }
  });

  controlsRow.append(...chipButtons, leakageBtn);
  slots.controlsEl.appendChild(controlsRow);

  return () => {
    activeDiagram?.destroy();
    leakageDiagram?.destroy();
  };
}
