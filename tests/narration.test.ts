import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  NARRATION_FADE_IN_MS,
  NARRATION_FADE_OUT_MS,
  NARRATION_HOLD_MIN_MS,
  parseAct1NarrationLines,
} from '../src/components/TransitEngine/Narration';

describe('M3-T08 Act I narration overlay', () => {
  it('parses both Act I narration lines verbatim from content/story.md', () => {
    const story = readFileSync(path.resolve(process.cwd(), 'content/story.md'), 'utf-8');
    const lines = parseAct1NarrationLines(story);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('The first thing a night train teaches you is that noise is a language.');
    expect(lines[1]).toBe(
      'Somewhere between the poles and the dark, a question forms: what is this trying to tell me?',
    );
  });

  it('uses specified fade-in (600ms), minimum hold (2000ms), and fade-out (400ms) durations', () => {
    expect(NARRATION_FADE_IN_MS).toBe(600);
    expect(NARRATION_HOLD_MIN_MS).toBe(2000);
    expect(NARRATION_FADE_OUT_MS).toBe(400);
  });
});
