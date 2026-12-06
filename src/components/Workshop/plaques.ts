import chromeJson from '../../../content/chrome.json';
import { isR1Enabled } from '../../lib/revision';

export interface ShelfPlaque {
  id: string;
  text: string;
}

export const SHELF_PLAQUES: readonly ShelfPlaque[] = [
  {
    id: 'mentaify',
    text: 'Mentaify — AI student wellness app · SIH 2025',
  },
  {
    id: 'prashikshan',
    text: 'Prashikshan — Smart India Hackathon · ~1,000 active users',
  },
];

export interface PlaquesHandle {
  elements: HTMLDivElement[];
  destroy: () => void;
}

/**
 * Mounts the two non-interactive shelf plaques (cream cards in M4, brass/enamel plates in R1).
 */
export function mountPlaques(container: HTMLElement): PlaquesHandle {
  const sourcePlaques = isR1Enabled() ? chromeJson.workshop.plaques : SHELF_PLAQUES;

  const elements = sourcePlaques.map((plaque) => {
    const el = document.createElement('div');
    el.className = 'workshop-plaque';
    el.dataset.plaqueId = plaque.id;
    el.setAttribute('aria-label', plaque.text);
    el.textContent = plaque.text;
    container.appendChild(el);
    return el;
  });

  return {
    elements,
    destroy() {
      for (const el of elements) {
        el.remove();
      }
    },
  };
}
