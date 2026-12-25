import './styles/global.css';
import './lib/gsap';
import chromeJson from '../content/chrome.json';
import { mountConcourse, type ConcourseHandle } from './components/Concourse/Concourse';
import { mountControlRoom, type ControlRoomHandle } from './components/ControlRoom/ControlRoom';
import { mountFooter, type FooterHandle } from './components/Footer/Footer';
import { mountHUD, type HudHandle } from './components/HUD/HUD';
import { mountLoader } from './components/Loader/Loader';
import { mountMoments, type MomentsHandle } from './components/Moments/Moments';
import { mountNavigator, type NavigatorHandle } from './components/Navigator/Navigator';
import { mountSkipJourney, type SkipJourneyHandle } from './components/SkipJourney/SkipJourney';
import { mountWorkshop, type WorkshopHandle } from './components/Workshop/Workshop';
import { prefersReducedMotion } from './lib/reduced-motion';
import { applyRevisionRootAttributes, isR1Enabled } from './lib/revision';
import { isDevTypeRoute } from './lib/type-systems';
import { initAct1, type Act1Handle } from './scenes/act1';
import { initEpilogue, type EpilogueHandle } from './scenes/epilogue';
import { initPrologue, type PrologueHandle } from './scenes/prologue';

export const SITE_TITLE = 'Signal Express — Rakshit Trivedi';

function ensureSkipLink(fallbackRoot: HTMLElement): HTMLAnchorElement {
  const existing = document.querySelector<HTMLAnchorElement>('a.skip-link');
  if (existing) {
    return existing;
  }

  const skipLink = document.createElement('a');
  skipLink.href = '#main-content';
  skipLink.className = 'skip-link';
  skipLink.textContent = 'Skip to main content';

  if (document.body) {
    document.body.prepend(skipLink);
  } else {
    fallbackRoot.prepend(skipLink);
  }

  return skipLink;
}

export function mountApp(root: HTMLElement | null): (() => void) | undefined {
  if (!root) {
    return undefined;
  }

  applyRevisionRootAttributes();
  if (isR1Enabled() && typeof document !== 'undefined') {
    document.title = chromeJson.siteTitle;
  }
  ensureSkipLink(root);

  const main = document.createElement('main');
  main.id = 'main-content';
  main.className = 'signal-express-shell';
  main.tabIndex = -1;

  const loaderHost = document.createElement('div');
  loaderHost.className = 'loader-host';

  root.replaceChildren(main, loaderHost);

  let prologue: PrologueHandle | null = null;
  let act1: Act1Handle | null = null;
  let workshop: WorkshopHandle | null = null;
  let controlRoom: ControlRoomHandle | null = null;
  let concourse: ConcourseHandle | null = null;
  let moments: MomentsHandle | null = null;
  let epilogue: EpilogueHandle | null = null;
  let footer: FooterHandle | null = null;
  let hud: HudHandle | null = null;
  let navigatorHandle: NavigatorHandle | null = null;
  let skipJourney: SkipJourneyHandle | null = null;
  let destroyLoaderFn: (() => void) | null = null;

  const teardownJourney = (): void => {
    navigatorHandle?.destroy();
    navigatorHandle = null;
    hud?.destroy();
    hud = null;
    footer?.destroy();
    footer = null;
    epilogue?.destroy();
    epilogue = null;
    moments?.destroy();
    moments = null;
    concourse?.destroy();
    concourse = null;
    controlRoom?.destroy();
    controlRoom = null;
    workshop?.destroy();
    workshop = null;
    act1?.destroy();
    act1 = null;
    prologue?.destroy();
    prologue = null;
  };

  const onBoarded = (): void => {
    if (!prologue) prologue = initPrologue(main);
    if (!act1) act1 = initAct1(main);
    if (!workshop) workshop = mountWorkshop(main);
    if (!controlRoom) controlRoom = mountControlRoom(main);
    if (!concourse) concourse = mountConcourse(main);
    if (!moments) moments = mountMoments(main);
    if (!epilogue) epilogue = initEpilogue(main);
    if (!footer) footer = mountFooter(main);
    if (!hud) hud = mountHUD(root);
    if (hud?.actionsSlot && skipBtn.parentElement !== hud.actionsSlot) {
      skipBtn.dataset.docked = 'true';
      hud.actionsSlot.appendChild(skipBtn);
    }
    if (!navigatorHandle) navigatorHandle = mountNavigator(root);
  };

  const skipBtn = document.createElement('button');
  skipBtn.type = 'button';
  skipBtn.className = 'skip-journey-btn';
  skipBtn.textContent = 'Skip the journey';

  const activateSkipJourney = (): void => {
    destroyLoaderFn?.();
    destroyLoaderFn = null;
    loaderHost.style.display = 'none';
    skipBtn.style.display = 'none';
    teardownJourney();
    if (!skipJourney) {
      skipJourney = mountSkipJourney(main, () => {
        skipJourney?.destroy();
        skipJourney = null;
        skipBtn.style.display = '';
        loaderHost.style.display = 'none';
        onBoarded();
      });
    }
  };

  skipBtn.addEventListener('click', activateSkipJourney);
  if (document.body) {
    document.body.appendChild(skipBtn);
  }

  if (prefersReducedMotion()) {
    activateSkipJourney();
  } else {
    loaderHost.addEventListener('boarded', onBoarded, { once: true });
    destroyLoaderFn = mountLoader(loaderHost);
  }

  return () => {
    loaderHost.removeEventListener('boarded', onBoarded);
    skipBtn.removeEventListener('click', activateSkipJourney);
    skipBtn.remove();
    destroyLoaderFn?.();
    skipJourney?.destroy();
    teardownJourney();
  };
}

if (typeof document !== 'undefined') {
  const rootEl = document.querySelector<HTMLElement>('#app');
  const pathname = typeof window !== 'undefined' ? window.location.pathname : undefined;
  if (rootEl && isDevTypeRoute(import.meta.env.DEV, pathname)) {
    void import('./dev/type').then(({ mountDevTypeRoute }) => {
      mountDevTypeRoute(rootEl);
    });
  } else {
    mountApp(rootEl);
  }
}
