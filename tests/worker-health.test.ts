import { describe, expect, it } from 'vitest';
import worker from '../worker/src/index';

describe('M0-T04 worker health and CORS', () => {
  it('returns 200 OK with status ok and locked CORS header on GET /health', async () => {
    const req = new Request('https://example.workers.dev/health', { method: 'GET' });
    const res = await worker.fetch(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://rakshittrivedi.cv');
    await expect(res.json()).resolves.toEqual({ status: 'ok' });
  });

  it('returns 405 with CORS header on non-GET /health', async () => {
    const req = new Request('https://example.workers.dev/health', { method: 'POST' });
    const res = await worker.fetch(req);

    expect(res.status).toBe(405);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://rakshittrivedi.cv');
  });

  it('returns 404 with CORS header on unknown routes', async () => {
    const req = new Request('https://example.workers.dev/unknown', { method: 'GET' });
    const res = await worker.fetch(req);

    expect(res.status).toBe(404);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://rakshittrivedi.cv');
  });
});
