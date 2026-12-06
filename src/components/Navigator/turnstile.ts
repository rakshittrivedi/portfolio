interface TurnstileGlobal {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      'error-callback'?: () => void;
      'expired-callback'?: () => void;
      theme?: 'dark' | 'light';
    },
  ) => string;
  remove?: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileGlobal;
  }
}

const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptPromise: Promise<boolean> | null = null;

function ensureTurnstileScript(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (window.turnstile) {
    return Promise.resolve(true);
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.turnstile)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', () => resolve(Boolean(window.turnstile)), { once: true });
    script.addEventListener('error', () => resolve(false), { once: true });
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/**
 * Renders Cloudflare Turnstile (when configured via `VITE_TURNSTILE_SITE_KEY`)
 * and returns a verification token, or `""` cleanly on failure (`M10-T02`).
 */
export async function getTurnstileToken(container?: HTMLElement): Promise<string> {
  const sitekey = (import.meta as { env?: Record<string, string | boolean | undefined> }).env
    ?.VITE_TURNSTILE_SITE_KEY;

  if (typeof sitekey !== 'string' || sitekey.trim().length === 0 || !container) {
    return '';
  }

  try {
    const loaded = await ensureTurnstileScript();
    if (!loaded || !window.turnstile) {
      return '';
    }

    return await new Promise<string>((resolve) => {
      let settled = false;
      const done = (val: string): void => {
        if (!settled) {
          settled = true;
          resolve(val);
        }
      };

      const timer = window.setTimeout(() => done(''), 12_000);
      container.replaceChildren();
      window.turnstile!.render(container, {
        sitekey: sitekey.trim(),
        theme: 'dark',
        callback: (token: string) => {
          window.clearTimeout(timer);
          done(token);
        },
        'error-callback': () => {
          window.clearTimeout(timer);
          done('');
        },
        'expired-callback': () => {
          window.clearTimeout(timer);
          done('');
        },
      });
    });
  } catch {
    return '';
  }
}
