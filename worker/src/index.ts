import { checkRateLimit } from './rate-limit';

const ALLOWED_ORIGIN = 'https://rakshittrivedi.cv';

const HTTP_STATUS = {
  OK: 200,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  TOO_MANY_REQUESTS: 429,
} as const;

function withResponseHeaders(response: Response, extraHeaders?: Record<string, string>): Response {
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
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
  async fetch(request: Request): Promise<Response> {
    const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const rate = await checkRateLimit(clientIp);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Too Many Requests' }, HTTP_STATUS.TOO_MANY_REQUESTS);
    }

    const url = new URL(request.url);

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
