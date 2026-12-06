import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseChromeCopy, parseKB } from '../src/lib/content';

const BANNED_WORD_RE = /\b(noises?|signals?|instruments?)\b/gi;

// Technical factual phrases explicitly allowed in Workshop & Control Room skill contexts.
const ALLOWED_EXCEPTIONS = [
  /signal processing/gi,
  /signal conditioning/gi,
  /signal-conditioning/gi,
];

function stripAllowedExceptions(text: string): string {
  let clean = text;
  for (const pattern of ALLOWED_EXCEPTIONS) {
    clean = clean.replace(pattern, '');
  }
  return clean;
}

describe('R1-T06 Voice guide & banned-word content guardrails', () => {
  const root = process.cwd();

  it('ships voice-guide.md and validates content/chrome.json copy', () => {
    expect(existsSync(path.resolve(root, 'content/voice-guide.md'))).toBe(true);
    const chromeRaw = JSON.parse(
      readFileSync(path.resolve(root, 'content/chrome.json'), 'utf-8'),
    ) as unknown;
    const chrome = parseChromeCopy(chromeRaw);
    expect(chrome.loader.trainName).toBe('Neighbourhood Express');
    expect(chrome.loader.passengerLabel).toBe('Passenger: you');
    expect(chrome.loader.classLabel).toBe('Class: window seat');
    expect(chrome.stations.map((s) => s.name)).not.toContain('Everywhere');
  });

  it('contains zero banned signal/noise/instrument wording in story.md and chrome.json', () => {
    const story = readFileSync(path.resolve(root, 'content/story.md'), 'utf-8');
    const chromeStr = readFileSync(path.resolve(root, 'content/chrome.json'), 'utf-8');

    const storyMatches = stripAllowedExceptions(story).match(BANNED_WORD_RE) ?? [];
    const chromeMatches = stripAllowedExceptions(chromeStr).match(BANNED_WORD_RE) ?? [];

    expect(storyMatches).toEqual([]);
    expect(chromeMatches).toEqual([]);
  });

  it('contains zero banned wording in non-workshop navigator-kb.json answers', () => {
    const kbRaw = JSON.parse(
      readFileSync(path.resolve(root, 'content/navigator-kb.json'), 'utf-8'),
    ) as unknown;
    const entries = parseKB(kbRaw);
    const workshopIds = new Set(['neurospeak', 'eeg-rl', 'stock', 'lendiq', 'urbaniq', 'geoai']);

    for (const entry of entries) {
      if (workshopIds.has(entry.id)) {
        continue;
      }
      const hits = stripAllowedExceptions(entry.answer).match(BANNED_WORD_RE) ?? [];
      expect(hits, `Unexpected banned word in KB entry "${entry.id}": ${hits.join(', ')}`).toEqual(
        [],
      );
    }
  });
});
