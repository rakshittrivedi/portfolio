import { describe, expect, it } from 'vitest';
import vercelConfig from '../vercel.json';

describe('M0-T02 vercel.json security headers', () => {
  it('defines headers for /(.*)', () => {
    const rule = vercelConfig.headers?.find((entry) => entry.source === '/(.*)');
    expect(rule).toBeDefined();
  });

  it('includes all five required security headers', () => {
    const rule = vercelConfig.headers?.find((entry) => entry.source === '/(.*)');
    const map = new Map((rule?.headers ?? []).map((h) => [h.key, h.value]));

    expect(map.get('Strict-Transport-Security')).toBe(
      'max-age=63072000; includeSubDomains; preload',
    );
    expect(map.get('X-Content-Type-Options')).toBe('nosniff');
    expect(map.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(map.get('Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=()');
    expect(map.get('Content-Security-Policy')).toContain("default-src 'self'");
    expect(map.get('Content-Security-Policy')).toContain('<GSAP_HASH>');
    expect(map.get('Content-Security-Policy')).toContain('<TURNSTILE_HASH>');
  });
});
