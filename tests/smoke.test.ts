import { describe, expect, it } from 'vitest';
import { SITE_TITLE } from '../src/main';

describe('M0-T01 smoke test', () => {
  it('exports the expected site title', () => {
    expect(SITE_TITLE).toBe('Signal Express — Rakshit Trivedi');
  });
});
