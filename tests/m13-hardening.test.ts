import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildMailtoHref, submitContactMessage } from '../src/components/Epilogue/Epilogue';
import worker from '../worker/src/index';

describe('M13 Hardening & SEO Metadata', () => {
  it('includes SEO description, Open Graph, Twitter cards, canonical link, and Person JSON-LD in index.html', () => {
    const html = readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
    expect(html).toContain('<title>Neighbourhood Express — Rakshit Trivedi</title>');
    expect(html).toContain('name="description"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:description"');
    expect(html).toContain('property="og:url"');
    expect(html).toContain('name="twitter:card"');
    expect(html).toContain('<link rel="canonical" href="https://rakshittrivedi.cv/" />');
    expect(html).toContain('"@type": "Person"');
    expect(html).toContain('Geetanjali Institute of Technical Studies (GITS), Udaipur');
    expect(html).toContain('rakshittrivedi106@gmail.com');
  });

  it('builds pre-addressed mailto drafts and submits direct contact requests cleanly', async () => {
    const href = buildMailtoHref({
      name: 'Ada Lovelace',
      email: 'ada@analytical.org',
      message: 'Loved the Workshop schematics!',
    });
    expect(href).toContain('mailto:rakshittrivedi106@gmail.com?');
    expect(href).toContain('Ada%20Lovelace');

    const mailtoFallback = await submitContactMessage(
      { name: 'Ada', email: 'ada@analytical.org', message: 'Hello from London' },
      {},
    );
    expect(mailtoFallback.ok).toBe(true);
    expect(mailtoFallback.mode).toBe('mailto');

    const endpointRes = await submitContactMessage(
      { name: 'Ada', email: 'ada@analytical.org', message: 'Hello from London' },
      { VITE_CONTACT_ENDPOINT: 'https://formspree.io/f/demo' },
      (async () => new Response(JSON.stringify({ ok: true }), { status: 200 })) as typeof fetch,
    );
    expect(endpointRes.ok).toBe(true);
    expect(endpointRes.mode).toBe('endpoint');
  });

  it('handles Worker POST /contact validation and returns 501 when mail relay is unconfigured', async () => {
    const badReq = new Request('https://example.workers.dev/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', email: 'not-an-email', message: 'hi' }),
    });
    const res400 = await worker.fetch(badReq, {});
    expect(res400.status).toBe(400);

    const unconfiguredReq = new Request('https://example.workers.dev/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ada Lovelace',
        email: 'ada@analytical.org',
        message: 'Testing direct inbox relay.',
      }),
    });
    const res501 = await worker.fetch(unconfiguredReq, {});
    expect(res501.status).toBe(501);
  });
});
