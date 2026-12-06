import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  parseAct2NarrationLine,
  WORKSHOP_FALLBACK_NARRATION,
} from '../src/components/Workshop/Workshop';

describe('M4-T01 Workshop room background & narration', () => {
  it('parses the Act II narration line verbatim from content/story.md', () => {
    const story = readFileSync(path.resolve(process.cwd(), 'content/story.md'), 'utf-8');
    expect(parseAct2NarrationLine(story)).toBe(
      'The room smells of solder and unfinished sentences.',
    );
    expect(WORKSHOP_FALLBACK_NARRATION).toBe('The room smells of solder and unfinished sentences.');
  });

  it('falls back cleanly when Act II header is missing', () => {
    expect(parseAct2NarrationLine('# Empty')).toBe(WORKSHOP_FALLBACK_NARRATION);
  });
});
