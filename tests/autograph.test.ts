import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('M2-T01 autograph SVG asset', () => {
  const svg = readFileSync(path.resolve(process.cwd(), 'assets/autograph.svg'), 'utf-8');

  it('uses the required 800x360 viewBox and stroke attributes', () => {
    expect(svg).toContain('viewBox="0 0 800 360"');
    expect(svg).toContain('stroke-linecap="round"');
    expect(svg).toContain('stroke-linejoin="round"');
    expect(svg).toContain('stroke-width="11"');
    expect(svg).toContain('fill="none"');
  });

  it('contains three <path> elements each with pathLength="1"', () => {
    const paths = [...svg.matchAll(/<path\b[^>]*>/g)].map((m) => m[0]);
    expect(paths).toHaveLength(3);
    for (const pathTag of paths) {
      expect(pathTag).toContain('pathLength="1"');
      expect(pathTag).toMatch(/\bd="M[^"]+"/);
    }
  });
});
