import kbRaw from '../../content/navigator-kb.json';
import { buildNavigatorSystemPrompt, retrieveAnswer, type KBEntry } from './kb-retrieval';
import { checkRateLimit, type KVNamespaceLike } from './rate-limit';

export const MAX_MESSAGE_CHARS = 500;
export const DEFAULT_WORKERS_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct';

export interface WorkersAIBinding {
  run: (
    model: string,
    input: {
      messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
      stream?: boolean;
    },
  ) => Promise<unknown>;
}

export interface NavigatorEnv {
  RATE_LIMIT?: KVNamespaceLike;
  TURNSTILE_SECRET?: string;
  AI_MODEL?: string;
  AI?: WorkersAIBinding;
  RESEND_API_KEY?: string;
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
  ALLOWED_ORIGINS?: string;
}

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Validates a Cloudflare Turnstile response token against siteverify (`M10-T03`).
 */
export async function validateTurnstile(
  token: string,
  ip: string,
  secret?: string,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  if (!token || !secret) {
    return false;
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      remoteip: ip,
    });
    const res = await fetchFn(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!res.ok) {
      return false;
    }
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}

export interface ChatHandlerDeps {
  fetchFn?: typeof fetch;
  kb?: readonly KBEntry[];
}

export async function handleChatRequest(
  request: Request,
  env: NavigatorEnv,
  jsonHeadersWrapper: (res: Response) => Response,
  deps: ChatHandlerDeps = {},
): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonHeadersWrapper(
      new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
    );
  }

  const body = payload as { message?: unknown; turnstileToken?: unknown };
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const turnstileToken = typeof body?.turnstileToken === 'string' ? body.turnstileToken : '';
  const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';

  if (env.TURNSTILE_SECRET) {
    const verified = await validateTurnstile(
      turnstileToken,
      clientIp,
      env.TURNSTILE_SECRET,
      deps.fetchFn,
    );
    if (!verified) {
      return jsonHeadersWrapper(
        new Response(JSON.stringify({ error: 'Turnstile verification failed' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }),
      );
    }
  }

  const rate = await checkRateLimit(clientIp, env.RATE_LIMIT);
  if (!rate.allowed) {
    return jsonHeadersWrapper(
      new Response(JSON.stringify({ error: 'Too Many Requests' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
    );
  }

  if (message.length === 0 || message.length > MAX_MESSAGE_CHARS) {
    return jsonHeadersWrapper(
      new Response(
        JSON.stringify({
          error: `Message must be between 1 and ${MAX_MESSAGE_CHARS} characters`,
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        },
      ),
    );
  }

  const kb = deps.kb ?? (kbRaw as KBEntry[]);

  // Tier 1: Workers AI (streaming SSE)
  if (env.AI && typeof env.AI.run === 'function') {
    const model = env.AI_MODEL || DEFAULT_WORKERS_AI_MODEL;
    try {
      const aiResult = await env.AI.run(model, {
        messages: [
          { role: 'system', content: buildNavigatorSystemPrompt(kb) },
          { role: 'user', content: message },
        ],
        stream: true,
      });

      if (aiResult instanceof ReadableStream) {
        return jsonHeadersWrapper(
          new Response(aiResult, {
            status: 200,
            headers: {
              'Content-Type': 'text/event-stream; charset=utf-8',
            },
          }),
        );
      }

      if (aiResult && typeof aiResult === 'object' && 'response' in aiResult) {
        return jsonHeadersWrapper(
          new Response(
            JSON.stringify({ answer: (aiResult as { response: string }).response, tier: 1 }),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json; charset=utf-8' },
            },
          ),
        );
      }
    } catch {
      // Error 3036 (daily quota exhausted) or AI runtime failure gracefully falls through to Tier 3.
    }
  }

  // Tier 3: Deterministic KB retrieval fallback
  const fallback = retrieveAnswer(message, kb);
  return jsonHeadersWrapper(
    new Response(
      JSON.stringify({
        answer: fallback.answer,
        ...(fallback.action ? { action: fallback.action } : {}),
        tier: 3,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      },
    ),
  );
}
