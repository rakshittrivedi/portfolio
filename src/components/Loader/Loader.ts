import chromeJson from '../../../content/chrome.json';
import rawAutographSvg from '../../../assets/autograph.svg?raw';
import { gsap } from '../../lib/gsap';
import { safeDuration } from '../../lib/reduced-motion';
import { isR1Enabled } from '../../lib/revision';
import { DURATIONS_MS } from '../../lib/tokens';
import './loader.css';

const BOARDED_KEY = 'boarded';
const AUTOGRAPH_PATH_MS = 400;
const BUTTON_FADE_MS = 300;

export interface LoaderOptions {
  onBoarded?: () => void;
}

export function isAlreadyBoarded(): boolean {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(BOARDED_KEY) === 'true';
  } catch {
    return false;
  }
}

function markBoarded(): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(BOARDED_KEY, 'true');
    }
  } catch {
    // Ignore storage failures in private/restricted browser contexts.
  }
}

/**
 * Parses the autograph SVG safely without embedding C2PA metadata nodes.
 */
export function buildAutographSvgElement(): SVGSVGElement | null {
  const stripped = rawAutographSvg.replace(/<metadata>[\s\S]*?<\/metadata>/gi, '');
  if (typeof DOMParser === 'undefined') {
    return null;
  }

  const doc = new DOMParser().parseFromString(stripped, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (!svg) {
    return null;
  }

  const imported = document.importNode(svg, true) as unknown as SVGSVGElement;
  for (const pathEl of imported.querySelectorAll('path')) {
    pathEl.setAttribute('stroke-dasharray', '1');
    pathEl.setAttribute('stroke-dashoffset', '1');
  }
  return imported;
}

function dispatchBoardedEvent(target: EventTarget): void {
  const event = new CustomEvent('boarded', { bubbles: true });
  target.dispatchEvent(event);
  if (typeof window !== 'undefined' && target !== window) {
    window.dispatchEvent(new CustomEvent('boarded'));
  }
}

/**
 * Mounts the Signal Express boarding-ticket loader, runs the sequential SVG
 * autograph draw animation, and reveals the "Board the train" CTA.
 * Skips immediately when sessionStorage `boarded=true` is already set.
 */
export function mountLoader(container: HTMLElement, options: LoaderOptions = {}): () => void {
  if (isAlreadyBoarded()) {
    options.onBoarded?.();
    dispatchBoardedEvent(container);
    return () => {};
  }

  const overlay = document.createElement('div');
  overlay.className = 'loader-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'loader-ticket-title');

  const ticket = document.createElement('section');
  ticket.className = 'boarding-ticket';

  const band = document.createElement('header');
  band.className = 'boarding-ticket__band';

  const r1 = isR1Enabled();
  const title = document.createElement('h1');
  title.id = 'loader-ticket-title';
  title.className = 'boarding-ticket__title';
  title.textContent = r1 ? chromeJson.loader.trainName : 'SIGNAL EXPRESS';

  const stamp = document.createElement('span');
  stamp.className = 'boarding-ticket__stamp';
  stamp.textContent = r1 ? chromeJson.loader.stamp : 'Boarding Pass';

  band.append(title, stamp);

  const body = document.createElement('div');
  body.className = 'boarding-ticket__body';

  const route = document.createElement('p');
  route.className = 'boarding-ticket__route';
  route.textContent = r1 ? chromeJson.loader.routeLine : 'Train 00101 · Udaipur → Everywhere';

  const meta = document.createElement('div');
  meta.className = 'boarding-ticket__meta';
  const passenger = document.createElement('span');
  passenger.textContent = r1 ? chromeJson.loader.passengerLabel : 'RAKSHIT TRIVEDI';
  const coach = document.createElement('span');
  coach.textContent = r1 ? chromeJson.loader.classLabel : 'SIGNAL CLASS · 01';
  meta.append(passenger, coach);

  const autographWrap = document.createElement('div');
  autographWrap.className = 'boarding-ticket__autograph';
  const svgEl = buildAutographSvgElement();
  if (svgEl) {
    autographWrap.appendChild(svgEl);
  }

  const actions = document.createElement('div');
  actions.className = 'boarding-ticket__actions';

  const boardBtn = document.createElement('button');
  boardBtn.type = 'button';
  boardBtn.className = 'boarding-ticket__board-btn';
  boardBtn.textContent = r1 ? chromeJson.loader.boardButton : 'Board the train';
  boardBtn.disabled = true;

  actions.appendChild(boardBtn);
  body.append(route, meta, autographWrap, actions);
  ticket.append(band, body);
  overlay.appendChild(ticket);
  container.appendChild(overlay);

  const maskPaths = svgEl ? Array.from(svgEl.querySelectorAll('.autograph-mask-path')) : [];
  const paths =
    maskPaths.length > 0 ? maskPaths : svgEl ? Array.from(svgEl.querySelectorAll('path')) : [];
  const timeline = gsap.timeline();

  for (const pathEl of paths) {
    timeline.to(pathEl, {
      strokeDashoffset: 0,
      duration: safeDuration(AUTOGRAPH_PATH_MS) / 1000,
      ease: 'sine.inOut',
    });
  }

  timeline.to(boardBtn, {
    opacity: 1,
    duration: safeDuration(BUTTON_FADE_MS) / 1000,
    ease: 'expo.out',
    onStart: () => {
      boardBtn.disabled = false;
    },
  });

  let exited = false;
  const handleBoardClick = (): void => {
    if (exited) {
      return;
    }
    exited = true;
    boardBtn.disabled = true;
    markBoarded();

    gsap.to(overlay, {
      opacity: 0,
      duration: safeDuration(DURATIONS_MS.slow) / 1000,
      ease: 'expo.out',
      onComplete: () => {
        overlay.remove();
        options.onBoarded?.();
        dispatchBoardedEvent(container);
      },
    });
  };

  boardBtn.addEventListener('click', handleBoardClick);

  return () => {
    timeline.kill();
    boardBtn.removeEventListener('click', handleBoardClick);
    overlay.remove();
  };
}
