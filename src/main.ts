import './styles/global.css';
import './lib/gsap';
import chromeJson from '../content/chrome.json';
import { mountConcourse, type ConcourseHandle } from './components/Concourse/Concourse';
import { mountControlRoom, type ControlRoomHandle } from './components/ControlRoom/ControlRoom';
import { mountHUD, type HudHandle } from './components/HUD/HUD';
import { mountLoader } from './components/Loader/Loader';
import { mountMoments, type MomentsHandle } from './components/Moments/Moments';
import { mountWorkshop, type WorkshopHandle } from './components/Workshop/Workshop';
import { applyRevisionRootAttributes, isR1Enabled } from './lib/revision';
import { isDevTypeRoute } from './lib/type-systems';
import { initAct1, type Act1Handle } from './scenes/act1';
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
  let hud: HudHandle | null = null;
  const onBoarded = (): void => {
    if (!prologue) {
      prologue = initPrologue(main);
    }
    if (!act1) {
      act1 = initAct1(main);
    }
    if (!workshop) {
      workshop = mountWorkshop(main);
    }
    if (!controlRoom) {
      controlRoom = mountControlRoom(main);
    }
    if (!concourse) {
      concourse = mountConcourse(main);
    }
    if (!moments) {
      moments = mountMoments(main);
    }
    if (!hud) {
      hud = mountHUD(root);
    }
  };

  loaderHost.addEventListener('boarded', onBoarded, { once: true });
  const destroyLoader = mountLoader(loaderHost);

  return () => {
    loaderHost.removeEventListener('boarded', onBoarded);
    destroyLoader();
    hud?.destroy();
    moments?.destroy();
    concourse?.destroy();
    controlRoom?.destroy();
    workshop?.destroy();
    act1?.destroy();
    prologue?.destroy();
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
