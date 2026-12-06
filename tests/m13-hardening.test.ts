import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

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
});
