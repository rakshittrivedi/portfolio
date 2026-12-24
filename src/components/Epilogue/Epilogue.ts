import autographRaw from '../../../assets/autograph.svg?raw';
import { loadStory } from '../../lib/content';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { DEFAULT_CONTACT_RECIPIENT, MAX_CONTACT_MESSAGE_CHARS } from '../../../worker/src/contact';
import { getTurnstileToken } from '../Navigator/turnstile';
import './epilogue.css';

const suitCutoutAssets = import.meta.glob<string>('../../../assets/generated/closeup-suit.webp', {
  eager: true,
  import: 'default',
});
const openFaceAssets = import.meta.glob<string>('../../../assets/source/people/open-face.png', {
  eager: true,
  import: 'default',
});

const SVG_NS = 'http://www.w3.org/2000/svg';

export const EPILOGUE_FALLBACK_LINE = "Just be kind. That's all.";

export const CONTACT_LINKS = [
  { label: 'Email', href: `mailto:${DEFAULT_CONTACT_RECIPIENT}`, external: false },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/rakshit-trivedi-794b9234b',
    external: true,
  },
  { label: 'GitHub', href: 'https://github.com/rakshittrivedi', external: true },
] as const;

export const SOCIAL_LINKS = CONTACT_LINKS.filter((item) => item.label !== 'Email');

export function parseEpilogueLine(markdown: string): string {
  const row = /^\|\s*Epilogue\s*\|[^|]+\|\s*(.+?)\s*\|$/m.exec(markdown)?.[1];
  if (row) {
    return row.replace(/\s*\(flourish[^)]*\)\s*$/i, '').trim();
  }
  return EPILOGUE_FALLBACK_LINE;
}

export interface ContactSubmission {
  name: string;
  email: string;
  message: string;
  turnstileToken?: string;
}

export interface ContactSubmitResult {
  ok: boolean;
  mode: 'endpoint' | 'worker' | 'mailto';
  mailtoHref?: string;
  detail: string;
}

/**
 * Formats a pre-addressed `mailto:` fallback URL when no live HTTP relay is active.
 */
export function buildMailtoHref(input: ContactSubmission): string {
  const subject = encodeURIComponent(`Neighbourhood Express — message from ${input.name.trim()}`);
  const body = encodeURIComponent(
    `${input.message.trim()}\n\n—\nFrom: ${input.name.trim()} (${input.email.trim()})`,
  );
  return `mailto:${DEFAULT_CONTACT_RECIPIENT}?subject=${subject}&body=${body}`;
}

/**
 * Dispatches a contact message directly to Rakshit's email via configured endpoint/Worker,
 * or transparently returns a prefilled `mailto:` draft when running offline without secrets.
 */
export async function submitContactMessage(
  input: ContactSubmission,
  envOverride?: Record<string, string | boolean | undefined>,
  fetchFn: typeof fetch = fetch,
): Promise<ContactSubmitResult> {
  const envVars =
    envOverride ?? (import.meta as { env?: Record<string, string | boolean | undefined> }).env;
  const contactEndpoint =
    typeof envVars?.VITE_CONTACT_ENDPOINT === 'string' ? envVars.VITE_CONTACT_ENDPOINT.trim() : '';
  const workerBase =
    typeof envVars?.VITE_NAVIGATOR_URL === 'string' ? envVars.VITE_NAVIGATOR_URL.trim() : '';

  if (contactEndpoint) {
    try {
      const res = await fetchFn(contactEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: input.name.trim(),
          email: input.email.trim(),
          message: input.message.trim(),
          _replyto: input.email.trim(),
          _subject: `Neighbourhood Express — message from ${input.name.trim()}`,
        }),
      });
      if (res.ok) {
        return {
          ok: true,
          mode: 'endpoint',
          detail: `Sent directly to ${DEFAULT_CONTACT_RECIPIENT}.`,
        };
      }
    } catch {
      // Fall through cleanly
    }
  }

  if (workerBase) {
    try {
      const endpoint = `${workerBase.replace(/\/$/, '')}/contact`;
      const res = await fetchFn(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: input.name.trim(),
          email: input.email.trim(),
          message: input.message.trim(),
          turnstileToken: input.turnstileToken ?? '',
        }),
      });
      if (res.ok) {
        return {
          ok: true,
          mode: 'worker',
          detail: `Delivered straight to ${DEFAULT_CONTACT_RECIPIENT}.`,
        };
      }
    } catch {
      // Fall through cleanly to mailto draft
    }
  }

  return {
    ok: true,
    mode: 'mailto',
    mailtoHref: buildMailtoHref(input),
    detail: `Opening your mail app addressed to ${DEFAULT_CONTACT_RECIPIENT}.`,
  };
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

function createEpilogueDawnSvg(): SVGSVGElement {
  const svg = createSvgEl('svg', {
    class: 'epilogue__scene-svg',
    viewBox: '0 0 1600 900',
    preserveAspectRatio: 'xMidYMid slice',
    'aria-hidden': 'true',
  });

  const defs = createSvgEl('defs', {});
  const horizonGlow = createSvgEl('radialGradient', {
    id: 'epi-dawn-glow',
    cx: '34%',
    cy: '78%',
    r: '62%',
  });
  horizonGlow.append(
    createSvgEl('stop', { offset: '0%', 'stop-color': '#ffd6a0', 'stop-opacity': '0.32' }),
    createSvgEl('stop', { offset: '36%', 'stop-color': '#f0c48a', 'stop-opacity': '0.13' }),
    createSvgEl('stop', { offset: '72%', 'stop-color': '#c06c3a', 'stop-opacity': '0.05' }),
    createSvgEl('stop', { offset: '100%', 'stop-color': '#07080b', 'stop-opacity': '0' }),
  );
  defs.appendChild(horizonGlow);

  svg.append(
    defs,
    createSvgEl('rect', { width: '1600', height: '900', fill: 'url(#epi-dawn-glow)' }),
    // Soft sun halo & canopy dawn rays
    createSvgEl('circle', {
      cx: '540',
      cy: '680',
      r: '190',
      fill: 'none',
      stroke: 'rgba(240, 196, 138, 0.14)',
      'stroke-width': '1',
      'stroke-dasharray': '4 8',
    }),
    createSvgEl('circle', {
      cx: '540',
      cy: '680',
      r: '320',
      fill: 'none',
      stroke: 'rgba(240, 196, 138, 0.08)',
      'stroke-width': '1',
    }),
    // Aravalli distant mountain ridges
    createSvgEl('path', {
      d: 'M 0 650 L 140 590 L 290 620 L 470 545 L 650 615 L 820 572 L 1010 622 L 1220 555 L 1410 605 L 1600 568 L 1600 900 L 0 900 Z',
      fill: 'rgba(10, 12, 18, 0.65)',
      stroke: 'rgba(240, 196, 138, 0.16)',
      'stroke-width': '1.2',
    }),
    createSvgEl('path', {
      d: 'M 0 705 L 195 658 L 380 688 L 575 636 L 780 685 L 980 648 L 1185 692 L 1420 650 L 1600 684 L 1600 900 L 0 900 Z',
      fill: 'rgba(7, 8, 11, 0.88)',
      stroke: 'rgba(240, 196, 138, 0.12)',
      'stroke-width': '1',
    }),
    // Converging terminus rails + sleepers ending at buffer stop
    createSvgEl('path', {
      d: 'M 320 900 L 520 682 M 760 900 L 560 682 M 468 740 L 612 740 M 436 776 L 644 776 M 402 814 L 678 814 M 368 854 L 712 854',
      fill: 'none',
      stroke: 'rgba(240, 196, 138, 0.2)',
      'stroke-width': '1.2',
    }),
    // End-of-line architectural buffer stop & green arrival signal dot
    createSvgEl('path', {
      d: 'M 516 682 L 516 660 L 564 660 L 564 682 M 506 672 L 574 672 M 1360 650 L 1360 548',
      fill: 'none',
      stroke: 'rgba(240, 196, 138, 0.34)',
      'stroke-width': '1.6',
    }),
    createSvgEl('circle', {
      cx: '1360',
      cy: '544',
      r: '4.5',
      fill: '#2dc653',
    }),
  );

  return svg;
}

function buildAutographReplayNode(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'epilogue__autograph';
  if (typeof DOMParser === 'undefined') {
    return wrap;
  }
  const doc = new DOMParser().parseFromString(autographRaw, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (svg instanceof SVGElement) {
    svg.setAttribute('aria-label', 'Rakshit autograph');
    const mask = svg.querySelector('mask');
    const maskedGroup = svg.querySelector('g[mask]');
    if (mask && maskedGroup) {
      const epilogueMaskId = 'autograph-mask-epilogue';
      mask.setAttribute('id', epilogueMaskId);
      maskedGroup.setAttribute('mask', `url(#${epilogueMaskId})`);
    }
    wrap.appendChild(document.importNode(svg, true));
  }
  return wrap;
}

function replayAutographPaths(container: HTMLElement): void {
  const maskPaths = Array.from(container.querySelectorAll('.autograph-mask-path'));
  if (maskPaths.length === 0) return;

  if (prefersReducedMotion()) {
    for (const p of maskPaths) {
      p.setAttribute('stroke-dasharray', '1');
      p.setAttribute('stroke-dashoffset', '0');
    }
    return;
  }

  for (const p of maskPaths) {
    p.setAttribute('stroke-dasharray', '1');
    p.setAttribute('stroke-dashoffset', '1');
  }
  const tl = gsap.timeline();
  maskPaths.forEach((p, idx) => {
    tl.to(
      p,
      {
        attr: { 'stroke-dashoffset': 0 },
        strokeDashoffset: 0,
        duration: 0.36,
        ease: 'sine.inOut',
      },
      idx * 0.24,
    );
  });
}

export interface EpilogueHandle {
  section: HTMLElement;
  destroy: () => void;
}

/**
 * Mounts the Epilogue dawn platform (`M11-T01` + R1 Finale Upgrade) with Aravalli dawn
 * linework, end-of-line buffer stop, portrait reveal, Seed 1 signature replay,
 * closing line, and direct email dispatch form.
 */
export function mountEpilogue(container: HTMLElement): EpilogueHandle {
  const section = document.createElement('section');
  section.id = 'epilogue';
  section.className = 'epilogue';
  section.dataset.scene = 'epilogue';
  section.setAttribute('aria-label', 'Epilogue — Dawn Platform');

  const sky = document.createElement('div');
  sky.className = 'epilogue__sky';
  sky.setAttribute('aria-hidden', 'true');

  const layout = document.createElement('div');
  layout.className = 'epilogue__layout';

  // Left column: presence, autograph & closing ethos
  const presence = document.createElement('div');
  presence.className = 'epilogue__presence';

  const kicker = document.createElement('p');
  kicker.className = 'epilogue__kicker';
  kicker.textContent = '07 · DAWN PLATFORM';

  const cutoutWrap = document.createElement('div');
  cutoutWrap.className = 'epilogue__cutout';
  const cutoutSrc = Object.values(suitCutoutAssets)[0] ?? Object.values(openFaceAssets)[0];
  if (cutoutSrc) {
    const img = document.createElement('img');
    img.src = cutoutSrc;
    img.alt = 'Rakshit Trivedi';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener(
      'error',
      () => {
        const ph = document.createElement('div');
        ph.className = 'epilogue__placeholder';
        ph.textContent = 'RT';
        cutoutWrap.replaceChildren(ph);
      },
      { once: true },
    );
    cutoutWrap.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'epilogue__placeholder';
    ph.textContent = 'RT';
    cutoutWrap.appendChild(ph);
  }

  const autographWrap = buildAutographReplayNode();

  const closing = document.createElement('h2');
  closing.className = 'epilogue__closing';
  closing.textContent = EPILOGUE_FALLBACK_LINE;

  const linksNav = document.createElement('nav');
  linksNav.className = 'epilogue__links';
  linksNav.setAttribute('aria-label', 'Social links');
  for (const link of SOCIAL_LINKS) {
    const a = document.createElement('a');
    a.className = 'epilogue__link';
    a.href = link.href;
    a.textContent = link.label;
    a.target = '_blank';
    a.rel = 'noopener';
    linksNav.appendChild(a);
  }

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'epilogue__link epilogue__link--copy';
  copyBtn.textContent = DEFAULT_CONTACT_RECIPIENT;
  copyBtn.title = 'Copy email address';
  copyBtn.addEventListener('click', () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(DEFAULT_CONTACT_RECIPIENT);
    }
    copyBtn.textContent = 'Copied to clipboard';
    window.setTimeout(() => {
      copyBtn.textContent = DEFAULT_CONTACT_RECIPIENT;
    }, 2000);
  });
  linksNav.appendChild(copyBtn);

  presence.append(kicker, cutoutWrap, autographWrap, closing, linksNav);

  // Right column: direct inbox dispatch card
  const card = document.createElement('div');
  card.id = 'epilogue-contact';
  card.className = 'epilogue__contact';

  const cardHeader = document.createElement('div');
  cardHeader.className = 'epilogue__contact-head';
  const cardKicker = document.createElement('p');
  cardKicker.className = 'epilogue__contact-kicker';
  cardKicker.textContent = 'DIRECT DISPATCH · END OF THE LINE';
  const cardTitle = document.createElement('h3');
  cardTitle.className = 'epilogue__contact-title';
  cardTitle.textContent = 'Write directly to my inbox';
  const cardSub = document.createElement('p');
  cardSub.className = 'epilogue__contact-sub';
  cardSub.textContent = `Replies go straight to ${DEFAULT_CONTACT_RECIPIENT}.`;
  cardHeader.append(cardKicker, cardTitle, cardSub);

  const form = document.createElement('form');
  form.className = 'epilogue__form';
  form.noValidate = true;

  const row = document.createElement('div');
  row.className = 'epilogue__form-row';

  const nameGroup = document.createElement('div');
  nameGroup.className = 'epilogue__field';
  const nameLabel = document.createElement('label');
  nameLabel.htmlFor = 'epilogue-name';
  nameLabel.textContent = 'Name';
  const nameInput = document.createElement('input');
  nameInput.id = 'epilogue-name';
  nameInput.name = 'name';
  nameInput.type = 'text';
  nameInput.required = true;
  nameInput.maxLength = 120;
  nameInput.placeholder = 'Your name';
  nameGroup.append(nameLabel, nameInput);

  const emailGroup = document.createElement('div');
  emailGroup.className = 'epilogue__field';
  const emailLabel = document.createElement('label');
  emailLabel.htmlFor = 'epilogue-email';
  emailLabel.textContent = 'Email';
  const emailInput = document.createElement('input');
  emailInput.id = 'epilogue-email';
  emailInput.name = 'email';
  emailInput.type = 'email';
  emailInput.required = true;
  emailInput.placeholder = 'you@domain.com';
  emailGroup.append(emailLabel, emailInput);

  row.append(nameGroup, emailGroup);

  const msgGroup = document.createElement('div');
  msgGroup.className = 'epilogue__field';
  const msgHeader = document.createElement('div');
  msgHeader.className = 'epilogue__field-head';
  const msgLabel = document.createElement('label');
  msgLabel.htmlFor = 'epilogue-message';
  msgLabel.textContent = 'Message';
  const msgCounter = document.createElement('span');
  msgCounter.className = 'epilogue__counter';
  msgCounter.textContent = `0 / ${MAX_CONTACT_MESSAGE_CHARS}`;
  msgHeader.append(msgLabel, msgCounter);

  const msgInput = document.createElement('textarea');
  msgInput.id = 'epilogue-message';
  msgInput.name = 'message';
  msgInput.rows = 4;
  msgInput.required = true;
  msgInput.maxLength = MAX_CONTACT_MESSAGE_CHARS;
  msgInput.placeholder = 'Project idea, hackathon, talk invite, or just say hello...';
  msgGroup.append(msgHeader, msgInput);

  const turnstileHost = document.createElement('div');
  turnstileHost.className = 'epilogue__turnstile';

  const actions = document.createElement('div');
  actions.className = 'epilogue__form-actions';

  const statusEl = document.createElement('p');
  statusEl.className = 'epilogue__status';
  statusEl.setAttribute('aria-live', 'polite');

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'epilogue__submit';
  submitBtn.textContent = 'Send message →';

  actions.append(statusEl, submitBtn);
  form.append(row, msgGroup, turnstileHost, actions);
  card.append(cardHeader, form);

  msgInput.addEventListener('input', () => {
    msgCounter.textContent = `${msgInput.value.length} / ${MAX_CONTACT_MESSAGE_CHARS}`;
  });

  let busy = false;
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (busy) return;

    const nameVal = nameInput.value.trim();
    const emailVal = emailInput.value.trim();
    const msgVal = msgInput.value.trim();

    if (!nameVal) {
      statusEl.dataset.state = 'error';
      statusEl.textContent = 'Please add your name.';
      nameInput.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      statusEl.dataset.state = 'error';
      statusEl.textContent = 'Please enter a valid return email.';
      emailInput.focus();
      return;
    }
    if (msgVal.length < 5) {
      statusEl.dataset.state = 'error';
      statusEl.textContent = 'Please write at least a short note.';
      msgInput.focus();
      return;
    }

    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';
    statusEl.dataset.state = 'pending';
    statusEl.textContent = 'Dispatching note...';

    try {
      const envVars = (import.meta as { env?: Record<string, string | boolean | undefined> }).env;
      const hasSiteKey =
        typeof envVars?.VITE_TURNSTILE_SITE_KEY === 'string' &&
        envVars.VITE_TURNSTILE_SITE_KEY.trim().length > 0;
      const turnstileToken = hasSiteKey ? await getTurnstileToken(turnstileHost) : '';

      const result = await submitContactMessage({
        name: nameVal,
        email: emailVal,
        message: msgVal,
        turnstileToken,
      });

      statusEl.dataset.state = 'success';
      statusEl.textContent = result.detail;

      if (result.mode === 'mailto' && result.mailtoHref) {
        const mailLink = document.createElement('a');
        mailLink.href = result.mailtoHref;
        mailLink.click();
      } else {
        form.reset();
        msgCounter.textContent = `0 / ${MAX_CONTACT_MESSAGE_CHARS}`;
      }
    } finally {
      busy = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send message →';
    }
  });

  layout.append(presence, card);
  section.append(sky, createEpilogueDawnSvg(), layout);
  container.appendChild(section);

  let active = true;
  void loadStory()
    .then((md) => {
      if (active) {
        closing.textContent = parseEpilogueLine(md);
      }
    })
    .catch(() => {});

  let revealTrigger: ScrollTrigger | null = null;
  let skyTrigger: ScrollTrigger | null = null;
  if (prefersReducedMotion()) {
    gsap.set(cutoutWrap, { opacity: 1, y: 0 });
    replayAutographPaths(autographWrap);
  } else {
    skyTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'center center',
      scrub: true,
      onUpdate: (self) => {
        section.style.setProperty('--dawn-progress', self.progress.toFixed(2));
      },
    });
    revealTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        gsap.to(cutoutWrap, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: 'expo.out',
        });
        window.setTimeout(() => {
          if (active) {
            replayAutographPaths(autographWrap);
          }
        }, 250);
      },
    });
  }

  return {
    section,
    destroy() {
      active = false;
      skyTrigger?.kill();
      revealTrigger?.kill();
      section.remove();
    },
  };
}
