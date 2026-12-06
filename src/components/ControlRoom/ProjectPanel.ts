export interface ProjectSummaryCard {
  id: string;
  title: string;
  narration: string;
}

export interface ProjectPanelHandle {
  element: HTMLElement;
  updateProjects: (projectIds: readonly string[], activeLeverLabels: readonly string[]) => void;
  close: () => void;
  isOpen: () => boolean;
  destroy: () => void;
}

const PROJECT_SUMMARIES: Record<string, ProjectSummaryCard> = {
  neurospeak: {
    id: 'neurospeak',
    title: 'NeuroSpeak',
    narration: 'A blink is a very small sentence.',
  },
  'eeg-rl': {
    id: 'eeg-rl',
    title: 'EEG-RL',
    narration: 'A brain, listening to itself.',
  },
  stock: {
    id: 'stock',
    title: 'Stock Return Predictor',
    narration: 'A crowd with a pulse and no manners.',
  },
  lendiq: {
    id: 'lendiq',
    title: 'LendIQ',
    narration:
      'A refusal that never reaches your record. And the night the sky was falling, when we kept working anyway.',
  },
  urbaniq: {
    id: 'urbaniq',
    title: 'UrbanIQ',
    narration: 'A city decides where to build its mercy.',
  },
  geoai: {
    id: 'geoai',
    title: 'Geo AI',
    narration: 'The land remembers what the paperwork forgot.',
  },
};

/**
 * Computes deduplicated union of related project IDs across pulled levers.
 */
export function computeRelatedProjectUnion(
  pulledProjectLists: ReadonlyArray<readonly string[]>,
): string[] {
  const seen = new Set<string>();
  const union: string[] = [];
  for (const list of pulledProjectLists) {
    for (const id of list) {
      if (!seen.has(id)) {
        seen.add(id);
        union.push(id);
      }
    }
  }
  return union;
}

/**
 * Mounts the right-sliding Control Room interlocked project panel (`M7-T03`).
 */
export function mountControlProjectPanel(
  container: HTMLElement,
  onResetLevers?: () => void,
): ProjectPanelHandle {
  const panel = document.createElement('aside');
  panel.className = 'control-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Matched projects for pulled levers');
  panel.setAttribute('aria-hidden', 'true');
  panel.dataset.open = 'false';

  const header = document.createElement('header');
  header.className = 'control-panel__header';

  const headingWrap = document.createElement('div');
  const kicker = document.createElement('p');
  kicker.className = 'control-panel__kicker';
  kicker.textContent = 'INTERLOCKED ROUTES';
  const title = document.createElement('h3');
  title.className = 'control-panel__title';
  title.textContent = 'Related Builds';
  headingWrap.append(kicker, title);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'control-panel__close';
  closeBtn.setAttribute('aria-label', 'Close control room panel');
  closeBtn.textContent = '✕';

  header.append(headingWrap, closeBtn);

  const leversMeta = document.createElement('p');
  leversMeta.className = 'control-panel__meta';

  const list = document.createElement('div');
  list.className = 'control-panel__cards';

  panel.append(header, leversMeta, list);
  container.appendChild(panel);

  let open = false;

  const close = (): void => {
    open = false;
    panel.dataset.open = 'false';
    panel.setAttribute('aria-hidden', 'true');
    onResetLevers?.();
  };

  const updateProjects = (
    projectIds: readonly string[],
    activeLeverLabels: readonly string[],
  ): void => {
    if (activeLeverLabels.length === 0) {
      open = false;
      panel.dataset.open = 'false';
      panel.setAttribute('aria-hidden', 'true');
      return;
    }

    open = true;
    panel.dataset.open = 'true';
    panel.setAttribute('aria-hidden', 'false');
    leversMeta.textContent = `Engaged: ${activeLeverLabels.join(' + ')}`;

    if (projectIds.length === 0) {
      const card = document.createElement('article');
      card.className = 'control-panel__card';
      const cardTitle = document.createElement('h4');
      cardTitle.textContent = 'The Concourse — Stage & Craft';
      const note = document.createElement('p');
      note.textContent =
        'Talks, workshops, and speaking notes live one station ahead in The Concourse.';
      card.append(cardTitle, note);
      list.replaceChildren(card);
      return;
    }

    const cards = projectIds
      .map((id) => PROJECT_SUMMARIES[id])
      .filter((item): item is ProjectSummaryCard => Boolean(item))
      .map((proj) => {
        const card = document.createElement('article');
        card.className = 'control-panel__card';
        card.dataset.projectId = proj.id;

        const cardTitle = document.createElement('h4');
        cardTitle.textContent = proj.title;

        const desc = document.createElement('p');
        desc.textContent = proj.narration;

        const jump = document.createElement('button');
        jump.type = 'button';
        jump.className = 'control-panel__jump';
        jump.textContent = 'View in Workshop ↑';
        jump.addEventListener('click', () => {
          close();
          document.querySelector('#act-2')?.scrollIntoView({ behavior: 'smooth' });
        });

        card.append(cardTitle, desc, jump);
        return card;
      });

    list.replaceChildren(...cards);
  };

  const onKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape' && open) {
      ev.preventDefault();
      close();
    }
  };

  closeBtn.addEventListener('click', close);
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
  }

  return {
    element: panel,
    updateProjects,
    close,
    isOpen: () => open,
    destroy() {
      closeBtn.removeEventListener('click', close);
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', onKeyDown);
      }
      panel.remove();
    },
  };
}
