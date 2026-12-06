import lendiqJson from '../../../../content/architectures/lendiq.json';
import { parseArchData, type ArchData } from '../../../lib/content';
import { mountArchDiagram } from '../../ArchDiagram/ArchDiagram';
import type { ProjectPanelSlots } from './NeuroSpeakPanel';

// TODO: confirm NLP extraction fields (C-03, C-04)

export interface LendIqRuleInputs {
  incomeK: number;
  debtRatio: number;
  creditScore: number;
}

export interface LendIqRuleResult {
  incomePass: boolean;
  debtPass: boolean;
  scorePass: boolean;
}

/**
 * Deterministic LendIQ eligibility rule evaluator (never predicts a probability).
 */
export function evaluateLendIqRules(input: LendIqRuleInputs): LendIqRuleResult {
  return {
    incomePass: input.incomeK > 30,
    debtPass: input.debtRatio < 40,
    scorePass: input.creditScore > 650,
  };
}

/**
 * Renders M6-T02 LendIQ panel with soft CIBIL note, MUJ HackX achievement,
 * interactive sliders driving 3 PASS/FAIL badges, and zero probability scores.
 */
export function renderLendIQPanel(slots: ProjectPanelSlots, overrideData?: ArchData): () => void {
  const data = overrideData ?? parseArchData(lendiqJson);

  slots.noticeEl.replaceChildren();
  slots.diagramEl.replaceChildren();
  slots.controlsEl.replaceChildren();

  const cibilNote = document.createElement('div');
  cibilNote.className = 'arch-notice-box';
  cibilNote.setAttribute('role', 'note');
  cibilNote.textContent =
    'Check eligibility before applying — a soft check that never touches your CIBIL score.';
  slots.noticeEl.appendChild(cibilNote);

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
  sidebarTitle.textContent = 'Milestone Context';

  const achievement = document.createElement('p');
  achievement.style.margin = '0';
  achievement.style.fontSize = '0.88rem';
  achievement.style.lineHeight = '1.45';
  achievement.style.color = 'var(--color-ticket-cream)';
  achievement.textContent =
    'Global top 25, MUJ HackX 3.0 — first international hackathon; led the team.';
  sidebar.append(sidebarTitle, achievement);
  split.append(diagramHost, sidebar);
  slots.diagramEl.appendChild(split);

  const diagram = mountArchDiagram(diagramHost, {
    nodes: data.nodes,
    edges: data.edges,
    animateFlow: true,
    noiseCleanToggle: false,
  });

  // Rule Engine Simulation Controls
  const simBox = document.createElement('div');
  simBox.className = 'arch-subcard';
  simBox.style.display = 'flex';
  simBox.style.flexDirection = 'column';
  simBox.style.gap = '0.75rem';

  const slidersRow = document.createElement('div');
  slidersRow.className = 'arch-controls-row';

  const state: LendIqRuleInputs = {
    incomeK: 55,
    debtRatio: 28,
    creditScore: 710,
  };

  const makeSlider = (
    label: string,
    min: number,
    max: number,
    initial: number,
    format: (v: number) => string,
    onChange: (v: number) => void,
  ): HTMLElement => {
    const wrap = document.createElement('label');
    wrap.className = 'arch-slider-group';
    const text = document.createElement('span');
    text.textContent = label;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.value = String(initial);
    const out = document.createElement('span');
    out.textContent = format(initial);
    input.addEventListener('input', () => {
      const val = Number(input.value);
      out.textContent = format(val);
      onChange(val);
      updateBadges();
    });
    wrap.append(text, input, out);
    return wrap;
  };

  const badgesRow = document.createElement('div');
  badgesRow.className = 'arch-controls-row';

  const makeBadgeEl = (): HTMLSpanElement => {
    const el = document.createElement('span');
    el.className = 'arch-concept-tag';
    el.style.fontSize = '0.7rem';
    return el;
  };
  const bIncome = makeBadgeEl();
  const bDebt = makeBadgeEl();
  const bScore = makeBadgeEl();
  badgesRow.append(bIncome, bDebt, bScore);

  const setBadgeState = (el: HTMLElement, label: string, passed: boolean): void => {
    el.textContent = `${label}: ${passed ? 'PASS' : 'FAIL'}`;
    el.style.borderColor = passed ? 'var(--color-signal-green)' : 'var(--color-signal-red)';
    el.style.color = passed ? 'var(--color-signal-green)' : 'var(--color-signal-red)';
    el.style.background = passed ? 'rgba(45, 198, 83, 0.14)' : 'rgba(230, 57, 70, 0.14)';
  };

  const updateBadges = (): void => {
    const res = evaluateLendIqRules(state);
    setBadgeState(bIncome, 'Income rule (>₹30k)', res.incomePass);
    setBadgeState(bDebt, 'Debt ratio (<40%)', res.debtPass);
    setBadgeState(bScore, 'Credit score (>650)', res.scorePass);
  };

  slidersRow.append(
    makeSlider(
      'Income',
      0,
      200,
      state.incomeK,
      (v) => `₹${v}k/mo`,
      (v) => {
        state.incomeK = v;
      },
    ),
    makeSlider(
      'Debt',
      0,
      100,
      state.debtRatio,
      (v) => `${v}%`,
      (v) => {
        state.debtRatio = v;
      },
    ),
    makeSlider(
      'Score',
      300,
      900,
      state.creditScore,
      (v) => String(v),
      (v) => {
        state.creditScore = v;
      },
    ),
  );

  updateBadges();
  simBox.append(slidersRow, badgesRow);
  slots.controlsEl.appendChild(simBox);

  return () => {
    diagram.destroy();
  };
}
