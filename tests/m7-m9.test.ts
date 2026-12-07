import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseAct4NarrationLine } from '../src/components/Concourse/Concourse';
import { CONCOURSE_STALLS } from '../src/components/Concourse/Stall';
import {
  CONTROL_ROOM_LEVERS,
  parseAct3NarrationLine,
} from '../src/components/ControlRoom/ControlRoom';
import { getLeverBandColor } from '../src/components/ControlRoom/Lever';
import { computeRelatedProjectUnion } from '../src/components/ControlRoom/ProjectPanel';
import { computeSwipeDirection, webpToAvifUrl } from '../src/components/Moments/Lightbox';
import { parseAct5NarrationLine, parseEventsJson } from '../src/components/Moments/Moments';

describe('M7 Control Room, M8 Concourse & M9 Moments', () => {
  const story = readFileSync(path.resolve(process.cwd(), 'content/story.md'), 'utf-8');

  it('defines all 10 Control Room levers, category colours, union logic, and Act III narration', () => {
    expect(CONTROL_ROOM_LEVERS).toHaveLength(10);
    expect(CONTROL_ROOM_LEVERS.map((l) => l.label)).toEqual([
      'Machine Learning',
      'Reinforcement Learning',
      'Signal Processing',
      'NLP',
      'Embedded Systems (ESP32)',
      'Geospatial AI',
      'Python & NumPy',
      'Full-Stack Web',
      'Research Writing',
      'Public Speaking',
    ]);
    expect(getLeverBandColor('ml-rl')).toBe('var(--color-signal-red)');
    expect(getLeverBandColor('signal-nlp')).toBe('var(--color-led-amber)');

    const ml = CONTROL_ROOM_LEVERS[0]!.relatedProjectIds;
    const geo = CONTROL_ROOM_LEVERS[5]!.relatedProjectIds;
    expect(computeRelatedProjectUnion([ml, geo])).toEqual([
      'neurospeak',
      'eeg-rl',
      'stock',
      'lendiq',
      'urbaniq',
      'geoai',
    ]);

    expect(parseAct3NarrationLine(story)).toContain(
      'nothing moves unless somebody decides it should',
    );
  });

  it('defines 4 Concourse stalls with Notice Board roles, placeholder, and Act IV narration', () => {
    expect(CONCOURSE_STALLS.map((s) => s.title)).toEqual([
      'Public Speaking',
      'Research & Writing',
      'Community & Roles',
      'And a good deal more',
    ]);
    const notice = CONCOURSE_STALLS.find((s) => s.id === 'notice-board');
    expect(notice?.pins).toEqual([
      'GDG AI/ML Lead (college)',
      'Google Student Ambassador (Gemini Program 2026)',
      'ML internship at Infyntrek',
    ]);
    expect(CONCOURSE_STALLS.find((s) => s.id === 'and-more')?.pins).toHaveLength(3);
    expect(CONCOURSE_STALLS.every((s) => s.content.length > 40)).toBe(true);
    expect(parseAct4NarrationLine(story)).toContain('A station is not only platforms.');
  });

  it('parses public/events.json, resolves AVIF paths, swipe thresholds, and Act V narration', () => {
    const raw = JSON.parse(
      readFileSync(path.resolve(process.cwd(), 'public/events.json'), 'utf-8'),
    ) as unknown;
    const events = parseEventsJson(raw);
    expect(events).toHaveLength(4);
    const techmanthan = events.find((e) => e.slug === 'techmanthan-2026');
    expect(techmanthan?.name).toBe('Techmanthan');
    expect(techmanthan?.year).toBe('2026');
    expect(techmanthan?.photos).toHaveLength(4);
    expect(webpToAvifUrl('/events/techmanthan-2026/cover.webp')).toBe(
      '/events/techmanthan-2026/cover.avif',
    );
    expect(computeSwipeDirection(200, 120)).toBe('next');
    expect(computeSwipeDirection(120, 200)).toBe('prev');
    expect(computeSwipeDirection(120, 130)).toBeNull();
    expect(parseAct5NarrationLine(story)).toBe(
      'Every photograph on this wall is a platform I once stood on.',
    );
  });
});
