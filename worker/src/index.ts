import { handleContactRequest } from './contact';
import { handleChatRequest, type NavigatorEnv } from './navigator';
import { checkRateLimit } from './rate-limit';

const ALLOWED_ORIGIN = 'https://rakshittrivedi.cv';

const HTTP_STATUS = {
  OK: 200,
  NO_CONTENT: 204,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  TOO_MANY_REQUESTS: 429,
} as const;

function withResponseHeaders(response: Response, extraHeaders?: Record<string, string>): Response {
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type');
  headers.set('Vary', 'Origin');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'no-store');
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      headers.set(key, value);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function jsonResponse(
  payload: Record<string, unknown>,
  status: number = HTTP_STATUS.OK,
  extraHeaders?: Record<string, string>,
): Response {
  return withResponseHeaders(
    new Response(JSON.stringify(payload), {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    }),
    extraHeaders,
  );
}

export default {
  async fetch(request: Request, env: NavigatorEnv = {}): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return withResponseHeaders(new Response(null, { status: HTTP_STATUS.NO_CONTENT }));
    }

    const url = new URL(request.url);

    if (url.pathname === '/chat') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method Not Allowed' }, HTTP_STATUS.METHOD_NOT_ALLOWED, {
          Allow: 'POST',
        });
      }
      return handleChatRequest(request, env, (res) => withResponseHeaders(res));
    }

    const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const rate = env.RATE_LIMIT
      ? await checkRateLimit(clientIp, env.RATE_LIMIT)
      : await checkRateLimit(clientIp);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Too Many Requests' }, HTTP_STATUS.TOO_MANY_REQUESTS);
    }

    if (url.pathname === '/contact') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method Not Allowed' }, HTTP_STATUS.METHOD_NOT_ALLOWED, {
          Allow: 'POST',
        });
      }
      return handleContactRequest(request, env, (res) => withResponseHeaders(res));
    }

    if (url.pathname === '/health') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'Method Not Allowed' }, HTTP_STATUS.METHOD_NOT_ALLOWED, {
          Allow: 'GET',
        });
      }
      return jsonResponse({ status: 'ok' }, HTTP_STATUS.OK);
    }

    return jsonResponse({ error: 'Not Found' }, HTTP_STATUS.NOT_FOUND);
  },
};
