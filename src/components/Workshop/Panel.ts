import { gsap } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { CAMERA_ARRIVED_EVENT, pullCamera, type CameraArrivedDetail } from './camera';
import './panel.css';

export const PANEL_FADE_MS = 400;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Computes the next element to focus during Tab / Shift+Tab focus trapping inside the dialog.
 */
export function getNextTrappedFocusElement<T>(
  focusables: readonly T[],
  activeElement: T | null,
  shiftKey: boolean,
): T | null {
  if (focusables.length === 0) {
    return null;
  }
  const first = focusables[0] ?? null;
  const last = focusables[focusables.length - 1] ?? null;
  const currentIndex = activeElement !== null ? focusables.indexOf(activeElement) : -1;

  if (shiftKey) {
    if (currentIndex <= 0) {
      return last;
    }
    return focusables[currentIndex - 1] ?? last;
  }

  if (currentIndex === -1 || currentIndex >= focusables.length - 1) {
    return first;
  }
  return focusables[currentIndex + 1] ?? first;
}

export function getFocusableElements(panelEl: HTMLElement): HTMLElement[] {
  return Array.from(panelEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true',
  );
}

export interface WorkshopPanelOptions {
  roomEl?: HTMLElement;
  onClose?: () => void;
}

export interface WorkshopPanelHandle {
  element: HTMLElement;
  dimmer: HTMLElement;
  titleEl: HTMLHeadingElement;
  closeBtn: HTMLButtonElement;
  noticeEl: HTMLDivElement;
  diagramEl: HTMLDivElement;
  controlsEl: HTMLDivElement;
  openPanel: (title: string) => void;
  close: () => void;
  isOpen: () => boolean;
  setPlaceholder: (name: string) => void;
  destroy: () => void;
}

/**
 * Mounts the Workshop architecture modal dialog (`role="dialog"`, `aria-modal="true"`)
 * with backdrop dimmer, Escape/dimmer close, camera pull-back, and Tab focus trapping.
 */
export function mountWorkshopPanel(
  container: HTMLElement,
  options: WorkshopPanelOptions = {},
): WorkshopPanelHandle {
  const dimmer = document.createElement('div');
  dimmer.className = 'workshop-dimmer';
  dimmer.setAttribute('aria-hidden', 'true');

  const panel = document.createElement('article');
  panel.className = 'arch-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'panel-title');
  panel.setAttribute('aria-hidden', 'true');

  const header = document.createElement('header');
  header.className = 'arch-panel__header';

  const titleEl = document.createElement('h2');
  titleEl.id = 'panel-title';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'arch-panel__close';
  closeBtn.setAttribute('aria-label', 'Close panel');
  closeBtn.textContent = '✕';

  header.append(titleEl, closeBtn);

  const noticeEl = document.createElement('div');
  noticeEl.className = 'arch-panel__notice';

  const diagramEl = document.createElement('div');
  diagramEl.className = 'arch-panel__diagram';

  const controlsEl = document.createElement('div');
  controlsEl.className = 'arch-panel__controls';

  panel.append(header, noticeEl, diagramEl, controlsEl);
  // Portal dimmer & modal to document.body so parent transforms/stacking contexts
  // (like workshop room camera push & shelf plaques) can never render above the modal.
  const portalHost = typeof document !== 'undefined' && document.body ? document.body : container;
  portalHost.append(dimmer, panel);

  let opened = false;
  let returnFocusTo: HTMLElement | null = null;
  let previousBodyOverflow = '';

  const setPlaceholder = (name: string): void => {
    noticeEl.replaceChildren();
    controlsEl.replaceChildren();
    const p = document.createElement('p');
    p.textContent = `Loading ${name}...`;
    diagramEl.replaceChildren(p);
  };

  const openPanel = (title: string): void => {
    if (!opened && typeof document !== 'undefined') {
      const active = document.activeElement;
      if (active instanceof HTMLElement) {
        returnFocusTo = active;
      }
      if (document.body) {
        previousBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
      }
    }

    opened = true;
    if (title) {
      titleEl.textContent = title;
    }

    gsap.killTweensOf([panel, dimmer]);
    dimmer.style.visibility = 'visible';
    dimmer.style.pointerEvents = 'auto';
    panel.style.visibility = 'visible';
    panel.style.pointerEvents = 'auto';
    panel.setAttribute('aria-hidden', 'false');

    if (prefersReducedMotion()) {
      gsap.set(dimmer, { opacity: 1 });
      gsap.set(panel, { opacity: 1 });
    } else {
      const durationSec = PANEL_FADE_MS / 1000;
      gsap.to(dimmer, { opacity: 1, duration: durationSec, ease: 'expo.out' });
      gsap.to(panel, { opacity: 1, duration: durationSec, ease: 'expo.out' });
    }

    closeBtn.focus();
  };

  const close = (): void => {
    if (!opened) {
      return;
    }
    opened = false;

    if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = previousBodyOverflow;
    }

    if (options.roomEl) {
      pullCamera(options.roomEl);
    }

    const finalizeHide = (): void => {
      if (opened) {
        return;
      }
      dimmer.style.visibility = 'hidden';
      dimmer.style.pointerEvents = 'none';
      panel.style.visibility = 'hidden';
      panel.style.pointerEvents = 'none';
      panel.setAttribute('aria-hidden', 'true');
    };

    gsap.killTweensOf([panel, dimmer]);
    if (prefersReducedMotion()) {
      gsap.set([dimmer, panel], { opacity: 0 });
      finalizeHide();
    } else {
      const durationSec = PANEL_FADE_MS / 1000;
      gsap.to(dimmer, { opacity: 0, duration: durationSec, ease: 'expo.in' });
      gsap.to(panel, {
        opacity: 0,
        duration: durationSec,
        ease: 'expo.in',
        onComplete: finalizeHide,
      });
    }

    const focusTarget = returnFocusTo;
    returnFocusTo = null;
    if (focusTarget && focusTarget.isConnected) {
      focusTarget.focus();
    }
    options.onClose?.();
  };

  const handleCameraArrived = (event: Event): void => {
    const customEvent = event as CustomEvent<CameraArrivedDetail>;
    const detail = customEvent.detail;
    openPanel(detail?.hotspotName || titleEl.textContent || 'Architecture');
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (!opened) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    if (event.key === 'Tab') {
      const focusables = getFocusableElements(panel);
      const next = getNextTrappedFocusElement(
        focusables,
        document.activeElement instanceof HTMLElement ? document.activeElement : null,
        event.shiftKey,
      );
      if (next) {
        event.preventDefault();
        next.focus();
      }
    }
  };

  closeBtn.addEventListener('click', close);
  dimmer.addEventListener('click', close);
  if (typeof window !== 'undefined') {
    window.addEventListener(CAMERA_ARRIVED_EVENT, handleCameraArrived);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', handleKeyDown);
  }

  return {
    element: panel,
    dimmer,
    titleEl,
    closeBtn,
    noticeEl,
    diagramEl,
    controlsEl,
    openPanel,
    close,
    isOpen: () => opened,
    setPlaceholder,
    destroy() {
      if (opened && typeof document !== 'undefined' && document.body) {
        document.body.style.overflow = previousBodyOverflow;
      }
      opened = false;
      gsap.killTweensOf([panel, dimmer]);
      closeBtn.removeEventListener('click', close);
      dimmer.removeEventListener('click', close);
      if (typeof window !== 'undefined') {
        window.removeEventListener(CAMERA_ARRIVED_EVENT, handleCameraArrived);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('keydown', handleKeyDown);
      }
      dimmer.remove();
      panel.remove();
    },
  };
}
