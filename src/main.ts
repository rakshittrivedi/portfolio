import './styles/global.css';
import './lib/gsap';

export const SITE_TITLE = 'Signal Express — Rakshit Trivedi';

export function mountApp(root: HTMLElement | null): void {
  if (!root) {
    return;
  }

  const main = document.createElement('main');
  main.id = 'main-content';
  main.className = 'signal-express-shell';

  const heading = document.createElement('h1');
  heading.textContent = 'Signal Express';

  const status = document.createElement('p');
  status.textContent = 'Track laid. Boarding opens soon.';

  main.append(heading, status);
  root.replaceChildren(main);
}

if (typeof document !== 'undefined') {
  mountApp(document.querySelector<HTMLElement>('#app'));
}
