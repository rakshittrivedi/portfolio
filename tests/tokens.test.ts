import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEPTH_COEFFICIENTS, DURATIONS_MS, EASINGS, PALETTE } from '../src/lib/tokens';

const REQUIRED_TOKENS = [
  '--color-ink-navy',
  '--color-station-yellow',
  '--color-led-amber',
  '--color-signal-red',
  '--color-signal-green',
  '--color-ticket-cream',
  '--color-white',
  '--font-board',
  '--font-body',
  '--font-mono',
  '--dur-instant',
  '--dur-fast',
  '--dur-mid',
  '--dur-slow',
  '--dur-cinematic',
  '--ease-out-expo',
  '--ease-in-expo',
  '--ease-spring',
  '--depth-bg',
  '--depth-mid1',
  '--depth-mid2',
  '--depth-near',
  '--depth-frame',
];

function extractCssVar(css: string, name: string): string | undefined {
  const match = new RegExp(`${name}:\\s*([^;]+);`).exec(css);
  return match?.[1]?.trim();
}

describe('M1-T02 design tokens and global reset', () => {
  const tokensCss = readFileSync(path.resolve(process.cwd(), 'src/styles/tokens.css'), 'utf-8');
  const globalCss = readFileSync(path.resolve(process.cwd(), 'src/styles/global.css'), 'utf-8');

  it('exports every token specified in design.md § 2', () => {
    for (const token of REQUIRED_TOKENS) {
      expect(tokensCss).toContain(`${token}:`);
    }
  });

  it('imports tokens and typography and sets ink-navy ground in global.css', () => {
    expect(globalCss).toContain("@import './tokens.css'");
    expect(globalCss).toContain("@import './typography.css'");
    expect(globalCss).toContain('box-sizing: border-box');
    expect(globalCss).toContain('background-color: var(--color-ink-navy)');
    expect(globalCss).toContain('color: var(--color-white)');
  });

  it('keeps TypeScript token constants in 1:1 parity with tokens.css', () => {
    expect(extractCssVar(tokensCss, '--color-ink-navy')).toBe(PALETTE.inkNavy);
    expect(extractCssVar(tokensCss, '--color-station-yellow')).toBe(PALETTE.stationYellow);
    expect(extractCssVar(tokensCss, '--color-led-amber')).toBe(PALETTE.ledAmber);
    expect(extractCssVar(tokensCss, '--color-signal-red')).toBe(PALETTE.signalRed);
    expect(extractCssVar(tokensCss, '--color-signal-green')).toBe(PALETTE.signalGreen);
    expect(extractCssVar(tokensCss, '--color-ticket-cream')).toBe(PALETTE.ticketCream);
    expect(extractCssVar(tokensCss, '--color-white')).toBe(PALETTE.white);

    expect(extractCssVar(tokensCss, '--dur-instant')).toBe(`${DURATIONS_MS.instant}ms`);
    expect(extractCssVar(tokensCss, '--dur-fast')).toBe(`${DURATIONS_MS.fast}ms`);
    expect(extractCssVar(tokensCss, '--dur-mid')).toBe(`${DURATIONS_MS.mid}ms`);
    expect(extractCssVar(tokensCss, '--dur-slow')).toBe(`${DURATIONS_MS.slow}ms`);
    expect(extractCssVar(tokensCss, '--dur-cinematic')).toBe(`${DURATIONS_MS.cinematic}ms`);

    expect(extractCssVar(tokensCss, '--ease-out-expo')).toBe(EASINGS.outExpo);
    expect(extractCssVar(tokensCss, '--ease-in-expo')).toBe(EASINGS.inExpo);
    expect(extractCssVar(tokensCss, '--ease-spring')).toBe(EASINGS.spring);

    expect(Number(extractCssVar(tokensCss, '--depth-bg'))).toBe(DEPTH_COEFFICIENTS.bg);
    expect(Number(extractCssVar(tokensCss, '--depth-mid1'))).toBe(DEPTH_COEFFICIENTS.mid1);
    expect(Number(extractCssVar(tokensCss, '--depth-mid2'))).toBe(DEPTH_COEFFICIENTS.mid2);
    expect(Number(extractCssVar(tokensCss, '--depth-near'))).toBe(DEPTH_COEFFICIENTS.near);
    expect(Number(extractCssVar(tokensCss, '--depth-frame'))).toBe(DEPTH_COEFFICIENTS.frame);
  });
});
