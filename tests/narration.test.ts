import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  NARRATION_FADE_IN_MS,
  NARRATION_FADE_OUT_MS,
  NARRATION_HOLD_MIN_MS,
  parseAct1NarrationLines,
} from '../src/components/TransitEngine/Narration';

describe('M3-T08 / R1 Act I narration overlay', () => {
  it('parses both Act I narration lines verbatim from content/story.md', () => {
    const story = readFileSync(path.resolve(process.cwd(), 'content/story.md'), 'utf-8');
    const lines = parseAct1NarrationLines(story);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      "A night train is the only honest way to arrive anywhere. Nothing to prove, nowhere to hide, only the window and whatever you're thinking.",
    );
    expect(lines[1]).toBe(
      'Somewhere between one platform and the next, you stop being the person who left.',
    );
  });

  it('also supports v1 bullet-line story syntax without regression', () => {
    const legacy = '- Act I (ride): "Line one." / "Line two."';
    expect(parseAct1NarrationLines(legacy)).toEqual(['Line one.', 'Line two.']);
  });

  it('uses specified fade-in (600ms), minimum hold (2000ms), and fade-out (400ms) durations', () => {
    expect(NARRATION_FADE_IN_MS).toBe(600);
    expect(NARRATION_HOLD_MIN_MS).toBe(2000);
    expect(NARRATION_FADE_OUT_MS).toBe(400);
  });
});
