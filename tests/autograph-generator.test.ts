import { describe, expect, it } from 'vitest';
import { generateAutograph } from '../scripts/generate-autograph.mjs';

function extractNumericCoords(d: string): number[] {
  const nums = d.match(/-?\d+(?:\.\d+)?/g) ?? [];
  return nums.map(Number);
}

describe('autograph generator', () => {
  it('is deterministic for the same seed and differs across seeds', () => {
    const a1 = generateAutograph(4);
    const a2 = generateAutograph(4);
    const b = generateAutograph(5);

    expect(a1.svg).toBe(a2.svg);
    expect(a1.strokeSvg).toBe(a2.strokeSvg);
    expect(a1.svg).not.toBe(b.svg);
    expect(a1.slantDeg).toBeGreaterThanOrEqual(8);
    expect(a1.slantDeg).toBeLessThanOrEqual(22);
  });

  it('outputs viewBox="0 0 800 360" under 20 KB with currentColor and no external assets', () => {
    for (let seed = 1; seed <= 8; seed += 1) {
      const result = generateAutograph(seed);
      expect(result.svg).toContain('viewBox="0 0 800 360"');
      expect(result.strokeSvg).toContain('viewBox="0 0 800 360"');
      expect(result.svg).toContain('fill="currentColor"');
      expect(result.strokeSvg).toContain('stroke="currentColor"');
      const withoutXmlns = result.svg.replace('xmlns="http://www.w3.org/2000/svg"', '');
      expect(withoutXmlns).not.toMatch(/<script|<image|https?:\/\//i);
      expect(result.byteSize).toBeLessThan(20 * 1024);
      expect(Buffer.byteLength(result.strokeSvg, 'utf-8')).toBeLessThan(20 * 1024);

      const maskOrders = [...result.svg.matchAll(/data-order="(\d+)"/g)].map((m) => Number(m[1]));
      expect(maskOrders).toEqual([1, 2, 3, 4]);
    }
  });

  it('keeps all path coordinates strictly inside the 800x360 viewBox', () => {
    for (let seed = 1; seed <= 8; seed += 1) {
      const { svg, strokeSvg } = generateAutograph(seed);
      for (const content of [svg, strokeSvg]) {
        const paths = [...content.matchAll(/\bd="([^"]+)"/g)].map((m) => m[1] ?? '');
        expect(paths.length).toBeGreaterThanOrEqual(4);

        for (const d of paths) {
          const coords = extractNumericCoords(d);
          expect(coords.length % 2).toBe(0);
          for (let i = 0; i < coords.length; i += 2) {
            const x = coords[i] ?? -1;
            const y = coords[i + 1] ?? -1;
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThanOrEqual(800);
            expect(y).toBeGreaterThanOrEqual(0);
            expect(y).toBeLessThanOrEqual(360);
          }
        }
      }
    }
  });
});
