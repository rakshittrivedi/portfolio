import './stall.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

export type StallId = 'loudspeaker' | 'reading-room' | 'notice-board' | 'and-more';

export interface StallDefinition {
  id: StallId;
  kicker: string;
  title: string;
  content: string;
  pins?: readonly string[];
  placeholder?: boolean;
  iconPaths: readonly string[];
}

export interface StallHandle {
  element: HTMLElement;
  setExpanded: (expanded: boolean) => void;
  isExpanded: () => boolean;
  destroy: () => void;
}

export const CONCOURSE_STALLS: readonly StallDefinition[] = [
  {
    id: 'loudspeaker',
    kicker: 'THE LOUDSPEAKER',
    title: 'Public Speaking',
    content:
      'I speak to large audiences at campus stages, founder meetups, and AI/ML developer sessions. Half of holding a room is knowing your material cold; the other half is turning technical depth into something human.',
    pins: [
      'Startup Talks & Campus Stages',
      'GDG AI/ML Sessions (GITS Udaipur)',
      'Google Gemini Student Ambassador Talks',
    ],
    iconPaths: [
      'M3 11 V15 L7 15 L14 19 V7 L7 11 Z',
      'M17 9 C18.8 10.8, 18.8 15.2, 17 17',
      'M20 7 C22.5 10, 22.5 16, 20 19',
    ],
  },
  {
    id: 'reading-room',
    kicker: 'THE READING ROOM',
    title: 'Research & Writing',
    content:
      'I write research papers alongside building prototypes — slowing fast ideas down until the experiments stand up on paper. Off the clock, my notebooks stay full of essays on history, philosophy, and mountain travel.',
    pins: [
      'Technical Research Papers',
      'System Architecture & Experiment Notes',
      'Philosophy, History & Long-Form Writing',
    ],
    iconPaths: ['M4 5 H12 V19 H4 Z M12 5 H20 V19 H12 Z', 'M7 9 H10 M7 13 H10 M14 9 H17 M14 13 H17'],
  },
  {
    id: 'notice-board',
    kicker: 'THE NOTICE BOARD',
    title: 'Community & Roles',
    content:
      'Platforms carried alongside the main track — organizing student workshops, shipping models, and helping teams hold together under pressure:',
    pins: [
      'GDG AI/ML Lead (college)',
      'Google Student Ambassador (Gemini Program 2026)',
      'ML internship at Infyntrek',
    ],
    iconPaths: ['M4 5 H20 V19 H4 Z', 'M7 10 H17 M7 14 H14', 'M12 3 V6'],
  },
  {
    id: 'and-more',
    kicker: 'OPEN STALL',
    title: 'And a good deal more',
    content:
      'Away from keyboards and soldering benches, I follow space exploration, read history and philosophy, and head to the mountains whenever the world gets loud. Every project still starts from one question: how do I give more to what I am building?',
    pins: [
      'Space, History & Philosophy',
      'Mountains & Quiet Notebooks',
      'Friendly Neighbourhood Builder Ethos',
    ],
    placeholder: false,
    iconPaths: ['M6 12 H6.1', 'M12 12 H12.1', 'M18 12 H18.1'],
  },
];

function createStallIcon(paths: readonly string[]): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'concourse-stall__icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.65');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  for (const d of paths) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}

/**
 * Mounts an expandable Concourse stall `<article>` (`M8-T02`).
 */
export function mountStall(container: HTMLElement, def: StallDefinition): StallHandle {
  const article = document.createElement('article');
  article.className = 'concourse-stall';
  article.dataset.stallId = def.id;
  article.dataset.expanded = 'false';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'concourse-stall__trigger';
  trigger.setAttribute('aria-expanded', 'false');

  const lead = document.createElement('span');
  lead.className = 'concourse-stall__lead';
  lead.appendChild(createStallIcon(def.iconPaths));

  const titleWrap = document.createElement('span');
  const kicker = document.createElement('span');
  kicker.className = 'concourse-stall__kicker';
  kicker.textContent = def.kicker;

  const title = document.createElement('h3');
  title.className = 'concourse-stall__title';
  title.textContent = def.title;
  titleWrap.append(kicker, title);
  lead.appendChild(titleWrap);

  const chevron = document.createElement('span');
  chevron.className = 'concourse-stall__chevron';
  chevron.setAttribute('aria-hidden', 'true');
  chevron.textContent = '+';

  trigger.append(lead, chevron);

  const body = document.createElement('div');
  body.className = 'concourse-stall__body';
  body.hidden = true;

  if (def.placeholder) {
    const p = document.createElement('p');
    p.className = 'todo-placeholder';
    p.textContent = def.content;
    body.appendChild(p);
  } else if (def.pins && def.pins.length > 0) {
    const intro = document.createElement('p');
    intro.className = 'concourse-stall__copy';
    intro.textContent = def.content;
    const ul = document.createElement('ul');
    ul.className = 'concourse-stall__pins';
    for (const pin of def.pins) {
      const li = document.createElement('li');
      li.className = 'concourse-stall__pin';
      li.textContent = pin;
      ul.appendChild(li);
    }
    body.append(intro, ul);
  } else {
    const p = document.createElement('p');
    p.className = 'concourse-stall__copy';
    p.textContent = def.content;
    body.appendChild(p);
  }

  article.append(trigger, body);
  container.appendChild(article);

  let expanded = false;
  const setExpanded = (next: boolean): void => {
    expanded = next;
    article.dataset.expanded = String(expanded);
    trigger.setAttribute('aria-expanded', String(expanded));
    body.hidden = !expanded;
  };

  const onClick = (): void => {
    setExpanded(!expanded);
  };

  const onKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape' && expanded) {
      ev.preventDefault();
      setExpanded(false);
    }
  };

  trigger.addEventListener('click', onClick);
  article.addEventListener('keydown', onKeyDown);

  return {
    element: article,
    setExpanded,
    isExpanded: () => expanded,
    destroy() {
      trigger.removeEventListener('click', onClick);
      article.removeEventListener('keydown', onKeyDown);
      article.remove();
    },
  };
}
