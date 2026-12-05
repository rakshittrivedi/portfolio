import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('M1-T01 self-hosted typography', () => {
  const cssPath = path.resolve(process.cwd(), 'src/styles/typography.css');
  const css = readFileSync(cssPath, 'utf-8');

  it('declares Bebas Neue, DM Sans, and JetBrains Mono with font-display: swap', () => {
    expect(css).toContain("font-family: 'Bebas Neue'");
    expect(css).toContain("font-family: 'DM Sans'");
    expect(css).toContain("font-family: 'JetBrains Mono'");
    expect(css).toContain('font-display: swap');
  });

  it('references only local woff2 assets that exist on disk (no external CDN)', () => {
    expect(css).not.toMatch(/https?:\/\//i);
    const urls = [...css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThanOrEqual(6);

    for (const rel of urls) {
      expect(rel).toBeDefined();
      const resolved = path.resolve(path.dirname(cssPath), rel ?? '');
      expect(existsSync(resolved)).toBe(true);
    }
  });
});
