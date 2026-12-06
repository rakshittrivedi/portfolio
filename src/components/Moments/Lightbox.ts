import { getFocusableElements, getNextTrappedFocusElement } from '../Workshop/Panel';
import './lightbox.css';

export interface EventGalleryItem {
  slug: string;
  name: string;
  year: string;
  cover: string;
  photos: readonly string[];
}

export function webpToAvifUrl(webpPath: string): string {
  return webpPath.replace(/\.webp$/i, '.avif');
}

/**
 * Resolves touch swipe direction along X axis (`next` when swiped left, `prev` when right).
 */
export function computeSwipeDirection(
  startX: number,
  endX: number,
  thresholdPx = 40,
): 'next' | 'prev' | null {
  const delta = endX - startX;
  if (Math.abs(delta) < thresholdPx) {
    return null;
  }
  return delta < 0 ? 'next' : 'prev';
}

export interface LightboxHandle {
  openEvent: (event: EventGalleryItem, startIndex?: number) => void;
  close: () => void;
  isOpen: () => boolean;
  destroy: () => void;
}

/**
 * Mounts the full-screen `<dialog>` event photo lightbox (`M9-T02`) with
 * Left/Right keyboard arrows, Escape close, thumbnail strip, aria-live announcements,
 * focus trap, and touch swipe navigation.
 */
export function mountLightbox(container: HTMLElement): LightboxHandle {
  const dialog = document.createElement('dialog');
  dialog.className = 'moments-lightbox';
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Event gallery lightbox');
  dialog.hidden = true;

  const topBar = document.createElement('div');
  topBar.className = 'moments-lightbox__top';

  const statusEl = document.createElement('div');
  statusEl.className = 'moments-lightbox__status';
  statusEl.setAttribute('aria-live', 'polite');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'moments-lightbox__close';
  closeBtn.setAttribute('aria-label', 'Close lightbox');
  closeBtn.textContent = '✕';
  topBar.append(statusEl, closeBtn);

  const stage = document.createElement('div');
  stage.className = 'moments-lightbox__stage';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'moments-lightbox__nav';
  prevBtn.setAttribute('aria-label', 'Previous photo');
  prevBtn.textContent = '←';

  const picture = document.createElement('picture');
  picture.className = 'moments-lightbox__picture';
  const source = document.createElement('source');
  source.type = 'image/avif';
  const img = document.createElement('img');
  img.className = 'moments-lightbox__img';
  picture.append(source, img);

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'moments-lightbox__nav';
  nextBtn.setAttribute('aria-label', 'Next photo');
  nextBtn.textContent = '→';

  stage.append(prevBtn, picture, nextBtn);

  const thumbsEl = document.createElement('div');
  thumbsEl.className = 'moments-lightbox__thumbs';

  dialog.append(topBar, stage, thumbsEl);
  container.appendChild(dialog);

  let activeEvent: EventGalleryItem | null = null;
  let activeIndex = 0;
  let opened = false;
  let returnFocusTo: HTMLElement | null = null;
  let touchStartX = 0;

  const renderFrame = (): void => {
    if (!activeEvent || activeEvent.photos.length === 0) return;
    const total = activeEvent.photos.length;
    activeIndex = ((activeIndex % total) + total) % total;
    const src = activeEvent.photos[activeIndex] ?? activeEvent.cover;

    source.srcset = webpToAvifUrl(src);
    img.src = src;
    img.alt = `${activeEvent.name} (${activeEvent.year}) photo ${activeIndex + 1} of ${total}`;
    statusEl.textContent = `${activeEvent.name}, ${activeEvent.year} — Photo ${activeIndex + 1} of ${total}`;

    Array.from(thumbsEl.children).forEach((btn, idx) => {
      if (idx === activeIndex) {
        btn.setAttribute('aria-current', 'true');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  };

  const step = (delta: number): void => {
    activeIndex += delta;
    renderFrame();
  };

  const close = (): void => {
    if (!opened) return;
    opened = false;
    dialog.hidden = true;
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    }
    returnFocusTo?.focus?.();
    returnFocusTo = null;
  };

  const openEvent = (event: EventGalleryItem, startIndex = 0): void => {
    returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    activeEvent = event;
    activeIndex = startIndex;
    opened = true;
    dialog.hidden = false;

    const thumbButtons = event.photos.map((photoUrl, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'moments-lightbox__thumb';
      btn.setAttribute('aria-label', `View photo ${idx + 1}`);
      const tImg = document.createElement('img');
      tImg.src = photoUrl;
      tImg.alt = `${event.name} thumbnail ${idx + 1}`;
      btn.appendChild(tImg);
      btn.addEventListener('click', () => {
        activeIndex = idx;
        renderFrame();
      });
      return btn;
    });
    thumbsEl.replaceChildren(...thumbButtons);

    renderFrame();
    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }
    closeBtn.focus();
  };

  const onKeyDown = (ev: KeyboardEvent): void => {
    if (!opened) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      close();
      return;
    }
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      step(-1);
      return;
    }
    if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      step(1);
      return;
    }
    if (ev.key === 'Tab') {
      const focusables = getFocusableElements(dialog);
      const next = getNextTrappedFocusElement(
        focusables,
        document.activeElement instanceof HTMLElement ? document.activeElement : null,
        ev.shiftKey,
      );
      if (next) {
        ev.preventDefault();
        next.focus();
      }
    }
  };

  const onTouchStart = (ev: TouchEvent): void => {
    touchStartX = ev.changedTouches[0]?.clientX ?? 0;
  };
  const onTouchEnd = (ev: TouchEvent): void => {
    const endX = ev.changedTouches[0]?.clientX ?? touchStartX;
    const dir = computeSwipeDirection(touchStartX, endX);
    if (dir === 'next') step(1);
    if (dir === 'prev') step(-1);
  };

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  stage.addEventListener('touchstart', onTouchStart, { passive: true });
  stage.addEventListener('touchend', onTouchEnd, { passive: true });
  dialog.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    close();
  });
  window.addEventListener('keydown', onKeyDown);

  return {
    openEvent,
    close,
    isOpen: () => opened,
    destroy() {
      close();
      window.removeEventListener('keydown', onKeyDown);
      dialog.remove();
    },
  };
}
