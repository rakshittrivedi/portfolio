import { describe, expect, it, vi } from 'vitest';
import worker from '../worker/src/index';
import * as rateLimit from '../worker/src/rate-limit';

describe('M0-T04 / M0-T05 worker health, CORS, and rate-limit stub', () => {
  it('returns 200 OK with status ok, security headers, and locked CORS header on GET /health', async () => {
    const req = new Request('https://example.workers.dev/health', { method: 'GET' });
    const res = await worker.fetch(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://rakshittrivedi.cv');
    expect(res.headers.get('Vary')).toBe('Origin');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    await expect(res.json()).resolves.toEqual({ status: 'ok' });
  });

  it('returns 405 with Allow: GET and CORS header on non-GET /health', async () => {
    const req = new Request('https://example.workers.dev/health', { method: 'POST' });
    const res = await worker.fetch(req);

    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('GET');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://rakshittrivedi.cv');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('returns 404 with CORS header on unknown routes', async () => {
    const req = new Request('https://example.workers.dev/unknown', { method: 'GET' });
    const res = await worker.fetch(req);

    expect(res.status).toBe(404);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://rakshittrivedi.cv');
  });

  it('checkRateLimit stub allows requests by default', async () => {
    await expect(rateLimit.checkRateLimit('127.0.0.1')).resolves.toEqual({ allowed: true });
  });

  it('returns 429 with CORS header when rate limit rejects request', async () => {
    const spy = vi.spyOn(rateLimit, 'checkRateLimit').mockResolvedValueOnce({ allowed: false });
    try {
      const req = new Request('https://example.workers.dev/health', {
        method: 'GET',
        headers: { 'CF-Connecting-IP': '203.0.113.10' },
      });
      const res = await worker.fetch(req);

      expect(spy).toHaveBeenCalledWith('203.0.113.10');
      expect(res.status).toBe(429);
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://rakshittrivedi.cv');
    } finally {
      spy.mockRestore();
    }
  });

  it('echoes configured ALLOWED_ORIGINS preview domains while locking out untrusted origins', async () => {
    const allowedReq = new Request('https://example.workers.dev/health', {
      method: 'GET',
      headers: { Origin: 'https://portfolio-preview.vercel.app' },
    });
    const env = { ALLOWED_ORIGINS: 'https://rakshittrivedi.cv,https://*.vercel.app' };
    const allowedRes = await worker.fetch(allowedReq, env);
    expect(allowedRes.headers.get('Access-Control-Allow-Origin')).toBe(
      'https://portfolio-preview.vercel.app',
    );

    const blockedReq = new Request('https://example.workers.dev/health', {
      method: 'GET',
      headers: { Origin: 'https://evil.example.com' },
    });
    const blockedRes = await worker.fetch(blockedReq, env);
    expect(blockedRes.headers.get('Access-Control-Allow-Origin')).toBe('https://rakshittrivedi.cv');
  });
});
