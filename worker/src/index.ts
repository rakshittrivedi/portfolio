import { handleContactRequest } from './contact';
import { handleChatRequest, type NavigatorEnv } from './navigator';
import { checkRateLimit } from './rate-limit';

const DEFAULT_ALLOWED_ORIGIN = 'https://rakshittrivedi.cv';

const HTTP_STATUS = {
  OK: 200,
  NO_CONTENT: 204,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  TOO_MANY_REQUESTS: 429,
} as const;

export function resolveAllowedOrigin(request: Request, env: NavigatorEnv = {}): string {
  const reqOrigin = request.headers.get('Origin')?.trim();
  if (!reqOrigin) {
    return DEFAULT_ALLOWED_ORIGIN;
  }
  let reqHost: string;
  let reqProtocol: string;
  try {
    const parsed = new URL(reqOrigin);
    reqHost = parsed.hostname;
    reqProtocol = parsed.protocol;
  } catch {
    return DEFAULT_ALLOWED_ORIGIN;
  }
  const configured = env.ALLOWED_ORIGINS?.split(',')
    .map((entry) => entry.trim())
    .filter(Boolean) ?? [DEFAULT_ALLOWED_ORIGIN];
  for (const pattern of configured) {
    if (pattern === reqOrigin) {
      return reqOrigin;
    }
    if (pattern.startsWith('https://*.') && reqProtocol === 'https:') {
      const domainSuffix = pattern.slice('https://*'.length);
      if (reqHost.endsWith(domainSuffix) && reqHost.length > domainSuffix.length) {
        return reqOrigin;
      }
    }
  }
  return configured[0] ?? DEFAULT_ALLOWED_ORIGIN;
}

function withResponseHeaders(
  response: Response,
  allowedOrigin: string = DEFAULT_ALLOWED_ORIGIN,
  extraHeaders?: Record<string, string>,
): Response {
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', allowedOrigin);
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
  allowedOrigin: string = DEFAULT_ALLOWED_ORIGIN,
  extraHeaders?: Record<string, string>,
): Response {
  return withResponseHeaders(
    new Response(JSON.stringify(payload), {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    }),
    allowedOrigin,
    extraHeaders,
  );
}

export default {
  async fetch(request: Request, env: NavigatorEnv = {}): Promise<Response> {
    const allowedOrigin = resolveAllowedOrigin(request, env);
    const decorate = (res: Response): Response => withResponseHeaders(res, allowedOrigin);

    if (request.method === 'OPTIONS') {
      return withResponseHeaders(
        new Response(null, { status: HTTP_STATUS.NO_CONTENT }),
        allowedOrigin,
      );
    }

    const url = new URL(request.url);

    if (url.pathname === '/chat') {
      if (request.method !== 'POST') {
        return jsonResponse(
          { error: 'Method Not Allowed' },
          HTTP_STATUS.METHOD_NOT_ALLOWED,
          allowedOrigin,
          {
            Allow: 'POST',
          },
        );
      }
      return handleChatRequest(request, env, decorate);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const rate = env.RATE_LIMIT
      ? await checkRateLimit(clientIp, env.RATE_LIMIT)
      : await checkRateLimit(clientIp);
    if (!rate.allowed) {
      return jsonResponse(
        { error: 'Too Many Requests' },
        HTTP_STATUS.TOO_MANY_REQUESTS,
        allowedOrigin,
      );
    }

    if (url.pathname === '/contact') {
      if (request.method !== 'POST') {
        return jsonResponse(
          { error: 'Method Not Allowed' },
          HTTP_STATUS.METHOD_NOT_ALLOWED,
          allowedOrigin,
          {
            Allow: 'POST',
          },
        );
      }
      return handleContactRequest(request, env, decorate);
    }

    if (url.pathname === '/health') {
      if (request.method !== 'GET') {
        return jsonResponse(
          { error: 'Method Not Allowed' },
          HTTP_STATUS.METHOD_NOT_ALLOWED,
          allowedOrigin,
          {
            Allow: 'GET',
          },
        );
      }
      return jsonResponse({ status: 'ok' }, HTTP_STATUS.OK, allowedOrigin);
    }

    return jsonResponse({ error: 'Not Found' }, HTTP_STATUS.NOT_FOUND, allowedOrigin);
  },
};
