import eegJson from '../../../content/architectures/eeg-rl.json';
import geoaiJson from '../../../content/architectures/geoai.json';
import lendiqJson from '../../../content/architectures/lendiq.json';
import neurospeakJson from '../../../content/architectures/neurospeak.json';
import stockJson from '../../../content/architectures/stock.json';
import urbaniqJson from '../../../content/architectures/urbaniq.json';
import chromeJson from '../../../content/chrome.json';
import type { ArchData } from '../../lib/content';
import { loadStory } from '../../lib/content';
import { parsePrologueParagraphs } from '../Billboard/Billboard';
import { parseAct4NarrationLine } from '../Concourse/Concourse';
import { CONCOURSE_STALLS } from '../Concourse/Stall';
import { CONTROL_ROOM_LEVERS, parseAct3NarrationLine } from '../ControlRoom/ControlRoom';
import { CONTACT_LINKS, EPILOGUE_FALLBACK_LINE, parseEpilogueLine } from '../Epilogue/Epilogue';
import { mountFooter } from '../Footer/Footer';
import { parseEventsJson } from '../Moments/Moments';
import { parseAct1NarrationLines } from '../TransitEngine/Narration';
import './skipjourney.css';

const PROJECTS: ReadonlyArray<{ id: string; data: ArchData }> = [
  { id: 'neurospeak', data: neurospeakJson as ArchData },
  { id: 'eeg-rl', data: eegJson as ArchData },
  { id: 'stock', data: stockJson as ArchData },
  { id: 'lendiq', data: lendiqJson as ArchData },
  { id: 'urbaniq', data: urbaniqJson as ArchData },
  { id: 'geoai', data: geoaiJson as ArchData },
];

export interface SkipJourneyHandle {
  element: HTMLElement;
  destroy: () => void;
}

/**
 * Mounts the zero-animation plain semantic HTML overview of the entire portfolio (`M11-T02`, `M11-T03`):
 * Prologue bio, Act I narration lines, Act II 6 projects with `<details>` architecture specs,
 * Act III 10 skills, Act IV 4 stalls, Act V photo wall grid, Epilogue & Footer.
 */
export function mountSkipJourney(
  container: HTMLElement,
  onReturnToJourney?: () => void,
): SkipJourneyHandle {
  const section = document.createElement('section');
  section.className = 'skip-journey';
  section.setAttribute('aria-label', 'Plain reading view');

  const wrap = document.createElement('div');
  wrap.className = 'skip-journey__container';

  const header = document.createElement('header');
  header.className = 'skip-journey__header';

  const titleWrap = document.createElement('div');
  const h1 = document.createElement('h1');
  h1.className = 'skip-journey__title';
  h1.textContent = chromeJson.hero.name;
  const sub = document.createElement('p');
  sub.className = 'skip-journey__subtitle';
  sub.textContent = `${chromeJson.hero.headline} · ${chromeJson.hero.tagline}`;
  titleWrap.append(h1, sub);
  header.appendChild(titleWrap);

  if (onReturnToJourney) {
    const returnBtn = document.createElement('button');
    returnBtn.type = 'button';
    returnBtn.className = 'skip-journey__return';
    returnBtn.textContent = 'Return to train journey';
    returnBtn.addEventListener('click', onReturnToJourney);
    header.appendChild(returnBtn);
  }

  // Prologue section
  const prologueSec = document.createElement('section');
  prologueSec.className = 'skip-journey__section';
  const prologueH2 = document.createElement('h2');
  prologueH2.textContent = 'Prologue — Home Base';
  const prologueList = document.createElement('div');
  prologueList.className = 'skip-journey__section';
  prologueSec.append(prologueH2, prologueList);

  // Act I section
  const act1Sec = document.createElement('section');
  act1Sec.className = 'skip-journey__section';
  const act1H2 = document.createElement('h2');
  act1H2.textContent = 'Act I — The Night Ride';
  const act1Ul = document.createElement('ul');
  act1Sec.append(act1H2, act1Ul);

  // Act II Projects (<details> per project)
  const act2Sec = document.createElement('section');
  act2Sec.className = 'skip-journey__section';
  const act2H2 = document.createElement('h2');
  act2H2.textContent = 'Act II — The Workshop (6 Projects)';
  act2Sec.appendChild(act2H2);

  for (const { data } of PROJECTS) {
    const details = document.createElement('details');
    details.className = 'skip-journey__details';
    const summary = document.createElement('summary');
    const conceptTag = data.meta.concept ? ' (concept)' : '';
    summary.textContent = `${data.meta.title}${conceptTag} — ${data.meta.narration}`;
    details.appendChild(summary);

    if (data.meta.disclaimer) {
      const disc = document.createElement('p');
      disc.textContent = data.meta.disclaimer;
      disc.style.color = 'var(--color-led-amber)';
      disc.style.marginTop = '0.5rem';
      details.appendChild(disc);
    }

    const nodes = data.nodes.length > 0 ? data.nodes : (data.paradigms?.[0]?.nodes ?? []);
    if (nodes.length > 0) {
      const ul = document.createElement('ul');
      ul.style.marginTop = '0.5rem';
      for (const n of nodes) {
        const li = document.createElement('li');
        li.textContent = `${n.label}: ${n.detail}`;
        ul.appendChild(li);
      }
      details.appendChild(ul);
    }
    act2Sec.appendChild(details);
  }

  // Act III Skills
  const act3Sec = document.createElement('section');
  act3Sec.className = 'skip-journey__section';
  const act3H2 = document.createElement('h2');
  act3H2.textContent = 'Act III — Control Room Skills (10)';
  const act3Note = document.createElement('p');
  act3Note.textContent = parseAct3NarrationLine('');
  const act3Ul = document.createElement('ul');
  for (const l of CONTROL_ROOM_LEVERS) {
    const li = document.createElement('li');
    li.textContent = l.label;
    act3Ul.appendChild(li);
  }
  act3Sec.append(act3H2, act3Note, act3Ul);

  // Act IV Concourse
  const act4Sec = document.createElement('section');
  act4Sec.className = 'skip-journey__section';
  const act4H2 = document.createElement('h2');
  act4H2.textContent = 'Act IV — The Concourse';
  const act4Note = document.createElement('p');
  act4Note.textContent = parseAct4NarrationLine('');
  const act4Ul = document.createElement('ul');
  for (const s of CONCOURSE_STALLS) {
    const li = document.createElement('li');
    const pinStr = s.pins ? ` (${s.pins.join('; ')})` : '';
    li.textContent = `${s.title}: ${s.content}${pinStr}`;
    act4Ul.appendChild(li);
  }
  act4Sec.append(act4H2, act4Note, act4Ul);

  // Act V Moments
  const act5Sec = document.createElement('section');
  act5Sec.className = 'skip-journey__section';
  const act5H2 = document.createElement('h2');
  act5H2.textContent = 'Act V — Moments';
  const photosGrid = document.createElement('div');
  photosGrid.className = 'skip-journey__photos';
  act5Sec.append(act5H2, photosGrid);

  // Epilogue + Contact
  const epiSec = document.createElement('section');
  epiSec.className = 'skip-journey__section';
  const epiH2 = document.createElement('h2');
  epiH2.textContent = 'Epilogue';
  const epiLine = document.createElement('p');
  epiLine.textContent = EPILOGUE_FALLBACK_LINE;
  const epiUl = document.createElement('ul');
  for (const link of CONTACT_LINKS) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = link.href;
    a.textContent = `${link.label}: ${link.href.replace(/^mailto:/, '')}`;
    a.style.color = 'var(--color-station-yellow)';
    if (link.external) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    li.appendChild(a);
    epiUl.appendChild(li);
  }
  epiSec.append(epiH2, epiLine, epiUl);

  wrap.append(header, prologueSec, act1Sec, act2Sec, act3Sec, act4Sec, act5Sec, epiSec);
  section.appendChild(wrap);
  const footer = mountFooter(section);
  container.appendChild(section);

  let active = true;
  void loadStory()
    .then((md) => {
      if (!active) return;
      const paras = parsePrologueParagraphs(md);
      prologueList.replaceChildren(
        ...paras.map((text) => {
          const p = document.createElement('p');
          p.textContent = text;
          return p;
        }),
      );
      const rideLines = parseAct1NarrationLines(md);
      act1Ul.replaceChildren(
        ...rideLines.map((line) => {
          const li = document.createElement('li');
          li.textContent = line;
          return li;
        }),
      );
      act3Note.textContent = parseAct3NarrationLine(md);
      act4Note.textContent = parseAct4NarrationLine(md);
      epiLine.textContent = parseEpilogueLine(md);
    })
    .catch(() => {});

  void fetch('/events.json')
    .then((r) => (r.ok ? r.json() : []))
    .then((raw) => {
      if (!active) return;
      const events = parseEventsJson(raw);
      const imgs: HTMLImageElement[] = [];
      for (const ev of events) {
        for (const p of ev.photos) {
          const img = document.createElement('img');
          img.src = p;
          img.alt = `${ev.name} (${ev.year}) event photo`;
          imgs.push(img);
        }
      }
      photosGrid.replaceChildren(...imgs);
    })
    .catch(() => {});

  return {
    element: section,
    destroy() {
      active = false;
      footer.destroy();
      section.remove();
    },
  };
}
