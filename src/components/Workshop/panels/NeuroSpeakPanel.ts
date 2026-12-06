import neurospeakJson from '../../../../content/architectures/neurospeak.json';
import { parseArchData, type ArchData } from '../../../lib/content';
import { mountArchDiagram, type ArchDiagramHandle } from '../../ArchDiagram/ArchDiagram';

const BLINK_PATH_EDGES: ReadonlyArray<readonly [string, string]> = [
  ['eog-electrodes', 'conditioning'],
  ['conditioning', 'esp32'],
  ['esp32', 'voice-alert'],
  ['esp32', 'caregiver-dashboard'],
];

const TOUCH_PATH_EDGES: ReadonlyArray<readonly [string, string]> = [
  ['touch-sensor', 'esp32'],
  ['esp32', 'voice-alert'],
  ['esp32', 'caregiver-dashboard'],
];

export interface ProjectPanelSlots {
  noticeEl: HTMLElement;
  diagramEl: HTMLElement;
  controlsEl: HTMLElement;
}

/**
 * Renders the M5-T03 NeuroSpeak architecture panel with Trigger Blink sequence,
 * live Signal Conditioning noise distortion slider, Blink/Touch toggle, and confirmed facts.
 */
export function renderNeuroSpeakPanel(
  slots: ProjectPanelSlots,
  overrideData?: ArchData,
): () => void {
  const data = overrideData ?? parseArchData(neurospeakJson);

  slots.noticeEl.replaceChildren();
  slots.diagramEl.replaceChildren();
  slots.controlsEl.replaceChildren();

  const narration = document.createElement('p');
  narration.className = 'arch-panel__narration';
  narration.textContent = data.meta.narration;
  slots.diagramEl.appendChild(narration);

  const split = document.createElement('div');
  split.className = 'arch-panel__split';

  const diagramHost = document.createElement('div');
  const sidebar = document.createElement('aside');
  sidebar.className = 'arch-facts';
  const sidebarTitle = document.createElement('h3');
  sidebarTitle.className = 'arch-facts__title';
  sidebarTitle.textContent = 'Confirmed Hardware Specs';

  const list = document.createElement('ul');
  list.className = 'arch-facts__list';
  const facts = data.meta.facts ?? {};
  const entries: Array<[string, string]> = [
    ['Build cost', String(facts.cost ?? '< ₹5,500 vs ₹1 lakh+ market')],
    ['Prototypes built', String(facts.prototypes ?? 2)],
    ['Recognition', String(facts.award ?? '3rd place hackathon')],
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
  split.append(diagramHost, sidebar);
  slots.diagramEl.appendChild(split);

  let inputMode: 'blink' | 'touch' = 'blink';
  const diagram: ArchDiagramHandle = mountArchDiagram(diagramHost, {
    nodes: data.nodes,
    edges: data.edges,
    animateFlow: true,
    noiseCleanToggle: true,
    highlightedEdgePairs: BLINK_PATH_EDGES,
    onNoiseCleanChange: (cleanMode) => {
      const targetVal = cleanMode ? 8 : 72;
      slider.value = String(targetVal);
      sliderReadout.textContent = `${targetVal}%`;
    },
  });

  // Controls Row
  const controlsRow = document.createElement('div');
  controlsRow.className = 'arch-controls-row';

  const triggerBtn = document.createElement('button');
  triggerBtn.type = 'button';
  triggerBtn.className = 'arch-btn arch-btn--primary';
  triggerBtn.textContent = 'Trigger Blink';
  triggerBtn.addEventListener('click', () => {
    const seq =
      inputMode === 'blink'
        ? ['eog-electrodes', 'conditioning', 'esp32', 'voice-alert']
        : ['touch-sensor', 'esp32', 'voice-alert'];
    void diagram.highlightPath(seq, 1200);
  });

  const modeBtn = document.createElement('button');
  modeBtn.type = 'button';
  modeBtn.className = 'arch-chip';
  modeBtn.setAttribute('aria-pressed', 'true');
  modeBtn.textContent = 'Input: Blink';
  modeBtn.addEventListener('click', () => {
    inputMode = inputMode === 'blink' ? 'touch' : 'blink';
    modeBtn.setAttribute('aria-pressed', String(inputMode === 'blink'));
    modeBtn.textContent = inputMode === 'blink' ? 'Input: Blink' : 'Input: Touch';
    diagram.setHighlightedEdges(inputMode === 'blink' ? BLINK_PATH_EDGES : TOUCH_PATH_EDGES);
  });

  const sliderWrap = document.createElement('label');
  sliderWrap.className = 'arch-slider-group';
  const sliderText = document.createElement('span');
  sliderText.textContent = 'Noise floor';
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '100';
  slider.value = '10';
  slider.setAttribute('aria-label', 'Conditioning noise level');
  const sliderReadout = document.createElement('span');
  sliderReadout.textContent = '10%';
  slider.addEventListener('input', () => {
    const lvl = Number(slider.value);
    sliderReadout.textContent = `${lvl}%`;
    diagram.setNoiseLevel(lvl);
  });
  sliderWrap.append(sliderText, slider, sliderReadout);

  controlsRow.append(triggerBtn, modeBtn, sliderWrap);
  slots.controlsEl.appendChild(controlsRow);

  return () => {
    diagram.destroy();
  };
}
