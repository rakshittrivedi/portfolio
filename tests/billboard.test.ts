import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parsePrologueParagraphs } from '../src/components/Billboard/Billboard';

describe('M2-T04 / R1 Billboard story parsing', () => {
  const story = readFileSync(path.resolve(process.cwd(), 'content/story.md'), 'utf-8');

  it('extracts all four prologue paragraphs cleanly without leaking narration rows', () => {
    const paragraphs = parsePrologueParagraphs(story);
    expect(paragraphs).toHaveLength(4);
    expect(paragraphs[0]).toContain("They say I'm smart, funny, and lazy");
    expect(paragraphs[1]).toContain('I build things that are meant to help:');
    expect(paragraphs[2]).toContain('friendly neighbourhood Spider-Man');
    expect(paragraphs[3]).toContain('just be kind.');
    expect(paragraphs.join('\n')).not.toContain('Tagline:');
    expect(paragraphs.join('\n')).not.toContain('Narration, act by act');
  });

  it('returns empty array when Prologue heading is missing', () => {
    expect(parsePrologueParagraphs('# Empty')).toEqual([]);
  });
});
