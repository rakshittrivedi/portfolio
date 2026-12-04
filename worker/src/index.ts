import { checkRateLimit } from './rate-limit';

const ALLOWED_ORIGIN = 'https://rakshittrivedi.cv';

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  headers.set('Vary', 'Origin');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return withCors(
    new Response(JSON.stringify(payload), {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    }),
  );
}

export default {
  async fetch(request: Request): Promise<Response> {
    const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const rate = await checkRateLimit(clientIp);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Too Many Requests' }, 429);
    }

    const url = new URL(request.url);

    if (url.pathname === '/health') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'Method Not Allowed' }, 405);
      }
      return jsonResponse({ status: 'ok' }, 200);
    }

    return jsonResponse({ error: 'Not Found' }, 404);
  },
};
