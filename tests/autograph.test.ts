import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('M2-T01 locked autograph SVG assets (seed 1)', () => {
  const maskedSvg = readFileSync(path.resolve(process.cwd(), 'assets/autograph.svg'), 'utf-8');
  const strokeSvg = readFileSync(
    path.resolve(process.cwd(), 'assets/autograph-stroke.svg'),
    'utf-8',
  );

  it('uses viewBox="0 0 800 360", currentColor, and locked seed 1', () => {
    expect(maskedSvg).toContain('viewBox="0 0 800 360"');
    expect(maskedSvg).toContain('data-seed="1"');
    expect(maskedSvg).toContain('fill="currentColor"');
    expect(maskedSvg).toContain('<mask id="autograph-mask-1"');

    expect(strokeSvg).toContain('viewBox="0 0 800 360"');
    expect(strokeSvg).toContain('data-seed="1"');
    expect(strokeSvg).toContain('stroke="currentColor"');
    expect(strokeSvg).toContain('stroke-linecap="round"');
    expect(strokeSvg).toContain('stroke-linejoin="round"');
    expect(strokeSvg).toContain('fill="none"');
  });

  it('contains four pen-order mask paths and four stroke fallback paths with pathLength="1"', () => {
    const maskPaths = [...maskedSvg.matchAll(/<path class="autograph-mask-path"[^>]*>/g)].map(
      (m) => m[0],
    );
    expect(maskPaths).toHaveLength(4);
    for (const p of maskPaths) {
      expect(p).toContain('pathLength="1"');
      expect(p).toContain('stroke-dasharray="1"');
      expect(p).toContain('stroke-dashoffset="1"');
    }

    const strokePaths = [...strokeSvg.matchAll(/<path\b[^>]*>/g)].map((m) => m[0]);
    expect(strokePaths).toHaveLength(4);
    for (const p of strokePaths) {
      expect(p).toContain('pathLength="1"');
      expect(p).toContain('stroke-dasharray="1"');
      expect(p).toContain('stroke-dashoffset="1"');
    }
  });
});
