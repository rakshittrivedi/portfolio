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
 * Mounts the two non-interactive Ticket Cream shelf plaques on the Workshop shelf.
 */
export function mountPlaques(container: HTMLElement): PlaquesHandle {
  const elements = SHELF_PLAQUES.map((plaque) => {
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
