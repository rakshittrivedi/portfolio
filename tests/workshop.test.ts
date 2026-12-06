import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createWorkshopHudDetail,
  isHotspotActivationKey,
  parseAct2NarrationLine,
  WORKSHOP_FALLBACK_NARRATION,
} from '../src/components/Workshop/Workshop';

describe('M4-T01 / M4-T06 Workshop room background, narration & interaction', () => {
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

  it('recognizes Enter and Space activation keys and formats HUD station payload', () => {
    expect(isHotspotActivationKey('Enter')).toBe(true);
    expect(isHotspotActivationKey(' ')).toBe(true);
    expect(isHotspotActivationKey('Escape')).toBe(false);
    expect(createWorkshopHudDetail('NeuroSpeak')).toEqual({
      stationIndex: -1,
      name: 'NeuroSpeak',
      nextName: 'The Workshop',
    });
  });
});
