import chromeJson from '../../../content/chrome.json';
import { CONTACT_LINKS } from '../Epilogue/Epilogue';
import './footer.css';

export const SPIDERMAN_FOOTNOTE = chromeJson.footerFootnote;

export interface FooterHandle {
  element: HTMLElement;
  destroy: () => void;
}

/**
 * Mounts the ticket-cream page footer (`M11-T05`) with verified contact links
 * and the non-affiliation Spider-Man footnote.
 */
export function mountFooter(container: HTMLElement): FooterHandle {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';

  const inner = document.createElement('div');
  inner.className = 'site-footer__inner';

  const nav = document.createElement('nav');
  nav.className = 'site-footer__links';
  nav.setAttribute('aria-label', 'Footer contact links');

  for (const item of CONTACT_LINKS) {
    const a = document.createElement('a');
    a.className = 'site-footer__link';
    a.href = item.href;
    a.textContent = item.label;
    if (item.external) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    nav.appendChild(a);
  }

  const footnote = document.createElement('p');
  footnote.className = 'site-footer__footnote';
  footnote.textContent = SPIDERMAN_FOOTNOTE;

  inner.append(nav, footnote);
  footer.appendChild(inner);
  container.appendChild(footer);

  return {
    element: footer,
    destroy() {
      footer.remove();
    },
  };
}
