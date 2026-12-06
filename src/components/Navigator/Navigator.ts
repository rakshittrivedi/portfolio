import kbRaw from '../../../content/navigator-kb.json';
import { retrieveAnswer, type KBEntry } from '../../../worker/src/kb-retrieval';
import { MAX_MESSAGE_CHARS } from '../../../worker/src/navigator';
import { NAVIGATOR_OPEN_EVENT } from '../HUD/HUD';
import { getTurnstileToken } from './turnstile';
import './navigator.css';

export const NAVIGATOR_DISCLAIMER =
  'AI answers about Rakshit, based on his portfolio notes. It can be wrong.';

export const NAVIGATOR_CHIPS: readonly string[] = [
  'Who is Rakshit?',
  'Tell me about NeuroSpeak',
  'What skills does he have?',
  'Take me to the Workshop',
  'How do I contact him?',
];

export interface NavigateDirective {
  action: 'navigate';
  target: string;
}

const TARGET_SELECTOR_MAP: Record<string, string> = {
  prologue: '#prologue',
  'home-base': '#prologue',
  act1: '#act-1',
  'night-ride': '#act-1',
  workshop: '#act-2',
  'control-room': '#act-3',
  concourse: '#concourse',
  moments: '#moments',
  epilogue: '#epilogue',
};

/**
 * Extracts trailing `{"action":"navigate","target":"..."}` JSON directive if present.
 */
export function parseNavigateDirective(text: string): {
  cleanText: string;
  directive: NavigateDirective | null;
} {
  const match = /\{"action"\s*:\s*"navigate"\s*,\s*"target"\s*:\s*"([^"]+)"\s*\}/.exec(text);
  if (!match || !match[1]) {
    return { cleanText: text.trim(), directive: null };
  }
  return {
    cleanText: text.replace(match[0], '').trim(),
    directive: { action: 'navigate', target: match[1] },
  };
}

export function formatCharCounter(length: number, max = MAX_MESSAGE_CHARS): string {
  return `${Math.max(0, max - length)} / ${max}`;
}

export interface NavigatorHandle {
  element: HTMLElement;
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
  destroy: () => void;
}

/**
 * Mounts the right-sliding Navigator Q&A drawer (`M10-T01`, `M10-T02`) connected to
 * HUD `"Navigator"` button with pinned disclaimer, 5 chips, Turnstile, streaming,
 * and automatic deterministic KB fallback when no remote Worker URL is configured.
 */
export function mountNavigator(container: HTMLElement): NavigatorHandle {
  const drawer = document.createElement('aside');
  drawer.className = 'navigator-drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-label', 'Route Navigator Assistant');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.dataset.open = 'false';

  const header = document.createElement('header');
  header.className = 'navigator-drawer__header';

  const titleWrap = document.createElement('div');
  const kicker = document.createElement('p');
  kicker.className = 'navigator-drawer__kicker';
  kicker.textContent = 'NEIGHBOURHOOD EXPRESS · NAVIGATOR';
  const title = document.createElement('h2');
  title.className = 'navigator-drawer__title';
  title.textContent = 'Ask about Rakshit';
  titleWrap.append(kicker, title);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'navigator-drawer__close';
  closeBtn.setAttribute('aria-label', 'Close navigator');
  closeBtn.textContent = '✕';
  header.append(titleWrap, closeBtn);

  const disclaimer = document.createElement('div');
  disclaimer.className = 'navigator-drawer__disclaimer';
  disclaimer.setAttribute('role', 'note');
  disclaimer.textContent = NAVIGATOR_DISCLAIMER;

  const chipsWrap = document.createElement('div');
  chipsWrap.className = 'navigator-drawer__chips';

  const messagesEl = document.createElement('div');
  messagesEl.className = 'navigator-drawer__messages';
  messagesEl.setAttribute('aria-live', 'polite');

  const turnstileHost = document.createElement('div');
  turnstileHost.className = 'navigator-drawer__turnstile';

  const form = document.createElement('form');
  form.className = 'navigator-drawer__form';

  const input = document.createElement('textarea');
  input.className = 'navigator-drawer__input';
  input.maxLength = MAX_MESSAGE_CHARS;
  input.placeholder = 'Ask about projects, skills, or ask to jump to a station...';
  input.setAttribute('aria-label', 'Question for Navigator');

  const foot = document.createElement('div');
  foot.className = 'navigator-drawer__foot';
  const counter = document.createElement('span');
  counter.className = 'navigator-drawer__counter';
  counter.textContent = formatCharCounter(0);
  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'navigator-drawer__submit';
  submitBtn.textContent = 'Send';
  foot.append(counter, submitBtn);
  form.append(input, foot);

  drawer.append(header, disclaimer, chipsWrap, messagesEl, turnstileHost, form);
  container.appendChild(drawer);

  let opened = false;
  let sending = false;
  let returnFocusTo: HTMLElement | null = null;

  const open = (): void => {
    if (opened) return;
    returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    opened = true;
    drawer.dataset.open = 'true';
    drawer.setAttribute('aria-hidden', 'false');
    input.focus();
  };

  const close = (): void => {
    if (!opened) return;
    opened = false;
    drawer.dataset.open = 'false';
    drawer.setAttribute('aria-hidden', 'true');
    returnFocusTo?.focus?.();
    returnFocusTo = null;
  };

  const executeNavigation = (target: string): void => {
    const cleanTarget = target.trim().toLowerCase();
    const sectionSelector = TARGET_SELECTOR_MAP[cleanTarget];
    if (sectionSelector) {
      window.setTimeout(() => close(), 650);
      document.querySelector(sectionSelector)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const hotspot = document.querySelector<HTMLElement>(
      `.workshop-hotspot[data-hotspot-id="${cleanTarget}"]`,
    );
    if (hotspot) {
      window.setTimeout(() => close(), 650);
      document.querySelector('#act-2')?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => hotspot.click(), 750);
    }
  };

  const appendBubble = (text: string, kind: 'user' | 'bot' | 'error'): HTMLDivElement => {
    const el = document.createElement('div');
    el.className = `navigator-msg navigator-msg--${kind}`;
    el.textContent = text;
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return el;
  };

  const handleSubmitText = async (rawMessage: string): Promise<void> => {
    const trimmed = rawMessage.trim();
    if (!trimmed || sending || trimmed.length > MAX_MESSAGE_CHARS) {
      return;
    }

    sending = true;
    submitBtn.disabled = true;
    appendBubble(trimmed, 'user');
    const botBubble = appendBubble('…', 'bot');

    const envVars = (import.meta as { env?: Record<string, string | boolean | undefined> }).env;
    const workerBase =
      typeof envVars?.VITE_NAVIGATOR_URL === 'string' ? envVars.VITE_NAVIGATOR_URL : '';
    const hasSiteKey =
      typeof envVars?.VITE_TURNSTILE_SITE_KEY === 'string' &&
      envVars.VITE_TURNSTILE_SITE_KEY.trim().length > 0;

    try {
      let turnstileToken = '';
      if (hasSiteKey) {
        turnstileToken = await getTurnstileToken(turnstileHost);
        if (!turnstileToken) {
          botBubble.classList.add('navigator-msg--error');
          botBubble.textContent = 'Verification failed. Try again.';
          return;
        }
      }

      if (workerBase) {
        const endpoint = `${workerBase.replace(/\/$/, '')}/chat`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: trimmed, turnstileToken }),
        });

        if (res.ok && res.headers.get('Content-Type')?.includes('text/event-stream') && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let collected = '';
          botBubble.textContent = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            for (const line of chunk.split(/\r?\n/)) {
              if (!line.startsWith('data:')) continue;
              const payload = line.slice(5).trim();
              if (payload === '[DONE]') continue;
              try {
                const parsed = JSON.parse(payload) as { response?: string };
                if (parsed.response) {
                  collected += parsed.response;
                  botBubble.textContent = parseNavigateDirective(collected).cleanText || '…';
                }
              } catch {
                collected += payload;
                botBubble.textContent = collected;
              }
            }
          }

          const { cleanText, directive } = parseNavigateDirective(collected);
          botBubble.textContent = cleanText || 'Done.';
          if (directive) executeNavigation(directive.target);
          return;
        }

        if (res.ok) {
          const data = (await res.json()) as {
            answer?: string;
            action?: { navigate?: string };
          };
          const parsed = parseNavigateDirective(data.answer ?? '');
          botBubble.textContent = parsed.cleanText || "I don't have that detail.";
          const navTarget = data.action?.navigate ?? parsed.directive?.target;
          if (navTarget) executeNavigation(navTarget);
          return;
        }
      }

      // Local deterministic Tier 3 KB retrieval fallback
      const result = retrieveAnswer(trimmed, kbRaw as KBEntry[]);
      botBubble.textContent = result.answer;
      if (result.action?.navigate) {
        executeNavigation(result.action.navigate);
      }
    } catch {
      const result = retrieveAnswer(trimmed, kbRaw as KBEntry[]);
      botBubble.textContent = result.answer;
      if (result.action?.navigate) {
        executeNavigation(result.action.navigate);
      }
    } finally {
      sending = false;
      submitBtn.disabled = false;
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  };

  for (const label of NAVIGATOR_CHIPS) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'navigator-drawer__chip';
    chip.textContent = label;
    chip.addEventListener('click', () => {
      void handleSubmitText(label);
    });
    chipsWrap.appendChild(chip);
  }

  input.addEventListener('input', () => {
    counter.textContent = formatCharCounter(input.value.length);
  });

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const val = input.value;
    input.value = '';
    counter.textContent = formatCharCounter(0);
    void handleSubmitText(val);
  });

  const onNavOpen = (): void => open();
  const onKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape' && opened) {
      ev.preventDefault();
      close();
    }
  };

  closeBtn.addEventListener('click', close);
  if (typeof window !== 'undefined') {
    window.addEventListener(NAVIGATOR_OPEN_EVENT, onNavOpen);
    window.addEventListener('keydown', onKeyDown);
  }

  return {
    element: drawer,
    open,
    close,
    isOpen: () => opened,
    destroy() {
      closeBtn.removeEventListener('click', close);
      if (typeof window !== 'undefined') {
        window.removeEventListener(NAVIGATOR_OPEN_EVENT, onNavOpen);
        window.removeEventListener('keydown', onKeyDown);
      }
      drawer.remove();
    },
  };
}
