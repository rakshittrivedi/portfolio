import { TYPE_SYSTEMS, type TypeSystemId, type TypeSystemSpec } from '../lib/type-systems';
import '../styles/type-systems.css';
import './type.css';

const SPECIMEN_COPY = {
  heroLine: 'Kind, curious, unhurried.',
  subName: 'Rakshit Trivedi',
  lead: "They say I'm smart, funny, and lazy, usually in that order, and I've made peace with the order. Funny, because the world is lighter with a joke in the pocket.",
  bio: "At my first international hackathon I led a team, made some bad calls, and we still finished in the global top twenty-five. When the noise gets heavy, I go to the mountains and think about what it means to be human. The only answer I trust so far: just be kind. That's all.",
  narration: 'The room smells of solder and unfinished sentences.',
  hudRoute: 'Neighbourhood Express · Udaipur → Workshop',
  hudMetrics: '014.2 KM · 088 KM/H',
  plates: [
    '01 · UDAIPUR PLATFORM',
    'MENTAIFY — AI STUDENT WELLNESS APP · SIH 2025',
    'PRASHIKSHAN — SMART INDIA HACKATHON · ~1,000 ACTIVE USERS',
  ],
};

function createSpecimenCard(spec: TypeSystemSpec): HTMLElement {
  const card = document.createElement('section');
  card.className = 'type-card';
  card.dataset.typeSystem = spec.id;
  card.setAttribute('aria-label', spec.name);

  card.innerHTML = `
    <header class="type-card__head">
      <div class="type-card__name">${spec.name}</div>
      <p class="type-card__meta">
        Display/UI: ${spec.displaySans.family.split(',')[0]?.replace(/'/g, '')} (${spec.displaySans.weights})<br />
        Prose/Narration: ${spec.proseSerif.family.split(',')[0]?.replace(/'/g, '')} (${spec.proseSerif.weights})<br />
        HUD Mono: JetBrains Mono · ${spec.licence}
      </p>
    </header>

    <div>
      <div class="type-specimen__kicker">01 · Hero Display (Sentence Case Sans)</div>
      <h2 class="type-specimen__hero">${SPECIMEN_COPY.heroLine}</h2>
      <p class="type-specimen__subname">${SPECIMEN_COPY.subName}</p>
    </div>

    <div>
      <div class="type-specimen__kicker">Bio Lead + 64ch Measure (Editorial Serif)</div>
      <p class="type-specimen__lead">${SPECIMEN_COPY.lead}</p>
      <p class="type-specimen__bio" style="margin-top:0.75rem">${SPECIMEN_COPY.bio}</p>
    </div>

    <div>
      <div class="type-specimen__kicker">Act Narration (Italic Serif)</div>
      <blockquote class="type-specimen__narration">${SPECIMEN_COPY.narration}</blockquote>
    </div>

    <div>
      <div class="type-specimen__kicker">Integrated HUD Strip (Mono Only)</div>
      <div class="type-specimen__hud">
        <span><span class="type-specimen__hud-dot"></span>${SPECIMEN_COPY.hudRoute}</span>
        <span>${SPECIMEN_COPY.hudMetrics}</span>
      </div>
    </div>

    <div>
      <div class="type-specimen__kicker">Station Plates (Uppercase Reserved Here)</div>
      <div class="type-specimen__plates">
        ${SPECIMEN_COPY.plates.map((plate) => `<span class="type-plate">${plate}</span>`).join('')}
      </div>
    </div>

    <div>
      <div class="type-specimen__kicker">Interactive Controls</div>
      <div class="type-specimen__actions">
        <button type="button" class="type-btn type-btn--primary">Board the train</button>
        <button type="button" class="type-btn type-btn--ghost">Open architecture</button>
        <button type="button" class="type-btn type-btn--skip">Skip journey ↓</button>
      </div>
    </div>

    <footer class="type-specimen__contrast">
      Ink contrast #eef2f4 on #07080b ≈ 17.5:1 (AAA) · Plate #0d1117 on #f5f0e8 ≈ 16.4:1 (AAA) · Fallback size-adjust: Sans ${spec.displaySans.fallbackAdjust}, Serif ${spec.proseSerif.fallbackAdjust}
    </footer>
  `;

  return card;
}

/**
 * Mounts the dev-only typography specimen playground at `/dev/type`.
 */
export function mountDevTypeRoute(root: HTMLElement): () => void {
  const page = document.createElement('main');
  page.id = 'main-content';
  page.className = 'dev-type';

  const topbar = document.createElement('header');
  topbar.className = 'dev-type__topbar';

  const titleWrap = document.createElement('div');
  const h1 = document.createElement('h1');
  h1.className = 'dev-type__heading';
  h1.textContent = 'R1 Typography Systems — /dev/type Specimen Comparison';
  const sub = document.createElement('p');
  sub.className = 'dev-type__sub';
  sub.textContent =
    'All open-licence (OFL-1.1), self-hosted via Fontsource with metric-matched fallbacks. Uppercase restricted strictly to small metadata & plates.';
  titleWrap.append(h1, sub);

  const controls = document.createElement('div');
  controls.className = 'dev-type__controls';

  const grid = document.createElement('div');
  grid.className = 'dev-type__grid';

  let filter: TypeSystemId | 'all' = 'all';

  const renderGrid = (): void => {
    const selected =
      filter === 'all' ? TYPE_SYSTEMS : TYPE_SYSTEMS.filter((spec) => spec.id === filter);
    grid.dataset.single = filter === 'all' ? 'false' : 'true';
    grid.replaceChildren(...selected.map(createSpecimenCard));

    for (const btn of controls.querySelectorAll<HTMLButtonElement>('button')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter));
    }
  };

  const modes: Array<{ id: TypeSystemId | 'all'; label: string }> = [
    { id: 'all', label: 'Compare All 3' },
    { id: 'bricolage-instrument', label: '01 Bricolage + Instrument' },
    { id: 'intertight-fraunces', label: '02 Inter Tight + Fraunces' },
    { id: 'barlow-newsreader', label: '03 Barlow + Newsreader' },
  ];

  for (const mode of modes) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dev-type__tab';
    btn.dataset.filter = mode.id;
    btn.textContent = mode.label;
    btn.addEventListener('click', () => {
      filter = mode.id;
      renderGrid();
    });
    controls.appendChild(btn);
  }

  topbar.append(titleWrap, controls);
  page.append(topbar, grid);
  root.replaceChildren(page);
  renderGrid();

  return () => {
    page.remove();
  };
}
