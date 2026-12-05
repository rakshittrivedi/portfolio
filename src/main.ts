import './styles/global.css';
import './lib/gsap';
import { mountLoader } from './components/Loader/Loader';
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

  ensureSkipLink(root);

  const main = document.createElement('main');
  main.id = 'main-content';
  main.className = 'signal-express-shell';
  main.tabIndex = -1;

  const loaderHost = document.createElement('div');
  loaderHost.className = 'loader-host';

  root.replaceChildren(main, loaderHost);

  let prologue: PrologueHandle | null = null;
  const onBoarded = (): void => {
    if (!prologue) {
      prologue = initPrologue(main);
    }
  };

  loaderHost.addEventListener('boarded', onBoarded, { once: true });
  const destroyLoader = mountLoader(loaderHost);

  return () => {
    loaderHost.removeEventListener('boarded', onBoarded);
    destroyLoader();
    prologue?.destroy();
  };
}

if (typeof document !== 'undefined') {
  mountApp(document.querySelector<HTMLElement>('#app'));
}
