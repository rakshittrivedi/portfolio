import { validateTurnstile, type NavigatorEnv } from './navigator';

export const DEFAULT_CONTACT_RECIPIENT = 'rakshittrivedi106@gmail.com';
export const MAX_CONTACT_NAME_CHARS = 120;
export const MAX_CONTACT_MESSAGE_CHARS = 1200;

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
  turnstileToken?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContactPayload(
  raw: unknown,
): { valid: true; data: ContactPayload } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Invalid JSON request body.' };
  }
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const email = typeof obj.email === 'string' ? obj.email.trim() : '';
  const message = typeof obj.message === 'string' ? obj.message.trim() : '';
  const turnstileToken = typeof obj.turnstileToken === 'string' ? obj.turnstileToken : undefined;

  if (!name || name.length > MAX_CONTACT_NAME_CHARS) {
    return { valid: false, error: 'Please enter a valid name.' };
  }
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (message.length < 5 || message.length > MAX_CONTACT_MESSAGE_CHARS) {
    return {
      valid: false,
      error: `Message must be between 5 and ${MAX_CONTACT_MESSAGE_CHARS} characters.`,
    };
  }

  return { valid: true, data: { name, email, message, turnstileToken } };
}

/**
 * Handles `POST /contact` via Resend API when `RESEND_API_KEY` is configured on the Worker.
 */
export async function handleContactRequest(
  request: Request,
  env: NavigatorEnv,
  decorate: (response: Response) => Response,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';

  let parsedBody: unknown;
  try {
    parsedBody = await request.json();
  } catch {
    return decorate(
      new Response(JSON.stringify({ ok: false, error: 'Invalid JSON.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
    );
  }

  const check = validateContactPayload(parsedBody);
  if (!check.valid) {
    return decorate(
      new Response(JSON.stringify({ ok: false, error: check.error }), {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
    );
  }

  if (env.TURNSTILE_SECRET) {
    const tokenOk = await validateTurnstile(
      check.data.turnstileToken ?? '',
      clientIp,
      env.TURNSTILE_SECRET,
      fetchFn,
    );
    if (!tokenOk) {
      return decorate(
        new Response(JSON.stringify({ ok: false, error: 'Verification failed.' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }),
      );
    }
  }

  if (!env.RESEND_API_KEY) {
    return decorate(
      new Response(
        JSON.stringify({ ok: false, error: 'Direct mail relay not configured on Worker.' }),
        {
          status: 501,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        },
      ),
    );
  }

  const recipient = env.CONTACT_TO_EMAIL?.trim() || DEFAULT_CONTACT_RECIPIENT;
  const sender = env.CONTACT_FROM_EMAIL?.trim() || 'Neighbourhood Express <onboarding@resend.dev>';

  const mailRes = await fetchFn('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: sender,
      to: [recipient],
      reply_to: check.data.email,
      subject: `[Portfolio] Message from ${check.data.name}`,
      text: `From: ${check.data.name} <${check.data.email}>\n\n${check.data.message}`,
    }),
  });

  if (!mailRes.ok) {
    return decorate(
      new Response(JSON.stringify({ ok: false, error: 'Mail provider rejected delivery.' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
    );
  }

  return decorate(
    new Response(JSON.stringify({ ok: true, mode: 'worker-resend' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }),
  );
}
