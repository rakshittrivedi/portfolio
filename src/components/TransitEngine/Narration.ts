import { loadStory } from '../../lib/content';
import { gsap } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import './narration.css';

export const NARRATION_FADE_IN_MS = 600;
export const NARRATION_HOLD_MIN_MS = 2000;
export const NARRATION_FADE_OUT_MS = 400;
export const NARRATION_TRIGGER_EVENT = 'act1NarrationTrigger';

export interface NarrationTriggerDetail {
  index: number;
  visible: boolean;
}

/**
 * Extracts Act I narration lines verbatim from content/story.md.
 */
export function parseAct1NarrationLines(markdown: string): string[] {
  const match = /^- Act I \(ride\):\s*(.+)$/m.exec(markdown);
  if (match?.[1]) {
    return [...match[1].matchAll(/"([^"]+)"/g)]
      .map((m) => m[1]?.trim() ?? '')
      .filter((line) => line.length > 0);
  }

  return markdown
    .split(/\r?\n/)
    .map((row) => /^\|\s*I\.\s*The Ride\s*\|[^|]+\|\s*(.+?)\s*\|$/i.exec(row)?.[1])
    .filter((cell): cell is string => Boolean(cell))
    .map((cell) => cell.replace(/\s*\(flourish[^)]*\)\s*$/i, '').trim())
    .filter((line) => line.length > 0);
}

export interface NarrationHandle {
  element: HTMLElement;
  lines: HTMLParagraphElement[];
  showLine: (index: number) => void;
  hideLine: (index: number) => void;
  destroy: () => void;
}

/**
 * Mounts Layer 7 Act I narration overlay driven by Act I scroll waypoints.
 */
export function mountNarration(container: HTMLElement, linesInput?: string[]): NarrationHandle {
  const wrapper = document.createElement('div');
  wrapper.className = 'transit-layer transit-narration';
  wrapper.setAttribute('aria-live', 'polite');

  const lineElements: HTMLParagraphElement[] = [];
  let active = true;
  let currentActive = -1;
  const shownAtMs = new Map<number, number>();
  const pendingHideTimers = new Map<number, number>();

  const populateLines = (linesText: string[]): void => {
    const nodes = linesText.map((text, idx) => {
      const p = document.createElement('p');
      p.className = 'transit-narration__line';
      p.dataset.narrationIndex = String(idx);
      p.setAttribute('aria-hidden', 'true');
      p.textContent = text;
      return p;
    });
    lineElements.splice(0, lineElements.length, ...nodes);
    wrapper.replaceChildren(...nodes);
  };

  if (linesInput) {
    populateLines(linesInput);
  }

  container.appendChild(wrapper);

  const clearPendingHide = (index: number): void => {
    const timer = pendingHideTimers.get(index);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      pendingHideTimers.delete(index);
    }
  };

  const performFadeOut = (index: number): void => {
    const el = lineElements[index];
    if (!el) {
      return;
    }
    gsap.killTweensOf(el);
    el.setAttribute('aria-hidden', 'true');

    if (prefersReducedMotion()) {
      gsap.set(el, { opacity: 0 });
      return;
    }

    gsap.to(el, {
      opacity: 0,
      duration: NARRATION_FADE_OUT_MS / 1000,
      ease: 'expo.in',
    });
  };

  const hideLine = (index: number): void => {
    const el = lineElements[index];
    if (!el) {
      return;
    }
    clearPendingHide(index);

    if (prefersReducedMotion()) {
      performFadeOut(index);
      return;
    }

    const shownAt = shownAtMs.get(index) ?? 0;
    const elapsed = performance.now() - shownAt;
    const words = (el.textContent ?? '').trim().split(/\s+/).filter(Boolean).length;
    const readHoldMs = Math.max(NARRATION_HOLD_MIN_MS, words * 220);
    const remainingHold = Math.max(0, readHoldMs - elapsed);

    if (remainingHold > 0 && typeof window !== 'undefined') {
      const timer = window.setTimeout(() => {
        pendingHideTimers.delete(index);
        if (currentActive !== index) {
          performFadeOut(index);
        }
      }, remainingHold);
      pendingHideTimers.set(index, timer);
      return;
    }

    performFadeOut(index);
  };

  const showLine = (index: number): void => {
    currentActive = index;
    const el = lineElements[index];
    if (!el) {
      return;
    }

    // Never allow two narration lines to overlap simultaneously
    for (let i = 0; i < lineElements.length; i++) {
      if (i !== index) {
        clearPendingHide(i);
        performFadeOut(i);
      }
    }

    clearPendingHide(index);
    shownAtMs.set(index, typeof performance !== 'undefined' ? performance.now() : 0);

    gsap.killTweensOf(el);
    el.setAttribute('aria-hidden', 'false');

    if (prefersReducedMotion()) {
      gsap.set(el, { opacity: 1 });
      return;
    }

    gsap.to(el, {
      opacity: 1,
      duration: NARRATION_FADE_IN_MS / 1000,
      ease: 'expo.out',
    });
  };

  const handleTriggerEvent = (event: Event): void => {
    const customEvent = event as CustomEvent<NarrationTriggerDetail>;
    const detail = customEvent.detail;
    if (!detail) {
      return;
    }

    if (detail.visible && detail.index >= 0) {
      showLine(detail.index);
    } else {
      const previous = currentActive;
      currentActive = -1;
      if (previous >= 0) {
        hideLine(previous);
      }
    }
  };

  if (!linesInput) {
    void loadStory()
      .then((markdown) => {
        if (!active) {
          return;
        }
        populateLines(parseAct1NarrationLines(markdown));
        if (currentActive >= 0) {
          showLine(currentActive);
        }
      })
      .catch(() => {
        // Leave narration overlay empty if story content fails to load.
      });
  }

  if (typeof window !== 'undefined') {
    window.addEventListener(NARRATION_TRIGGER_EVENT, handleTriggerEvent);
  }

  return {
    element: wrapper,
    lines: lineElements,
    showLine,
    hideLine,
    destroy() {
      active = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener(NARRATION_TRIGGER_EVENT, handleTriggerEvent);
      }
      for (const timer of pendingHideTimers.values()) {
        window.clearTimeout(timer);
      }
      pendingHideTimers.clear();
      for (const el of lineElements) {
        gsap.killTweensOf(el);
      }
      wrapper.remove();
    },
  };
}
