import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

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
});
