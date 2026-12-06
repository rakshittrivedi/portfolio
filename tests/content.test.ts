import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadArchitecture, loadKB, loadStory, parseArchData, parseKB } from '../src/lib/content';

describe('M1-T06 content loaders and schema validation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('validates the real navigator-kb.json against KBEntry schema', () => {
    const raw = JSON.parse(
      readFileSync(path.resolve(process.cwd(), 'content/navigator-kb.json'), 'utf-8'),
    ) as unknown;
    const entries = parseKB(raw);
    expect(entries.length).toBeGreaterThan(10);
    expect(entries.some((e) => e.id === 'neurospeak')).toBe(true);
  });

  it('loads story markdown via loadStory()', async () => {
    const storyText = readFileSync(path.resolve(process.cwd(), 'content/story.md'), 'utf-8');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(storyText, { status: 200 })),
    );

    const loaded = await loadStory();
    expect(loaded).toContain('Neighbourhood Express');
  });

  it('loads KB via loadKB() and rejects malformed KB payloads', async () => {
    const kbText = readFileSync(path.resolve(process.cwd(), 'content/navigator-kb.json'), 'utf-8');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(kbText, { status: 200 })),
    );

    const kb = await loadKB();
    expect(kb.find((e) => e.id === 'who')?.answer).toContain('Rakshit Trivedi');

    expect(() => parseKB({ not: 'an array' })).toThrow();
  });

  it('validates ArchData and prevents invalid architecture IDs', async () => {
    const sample = {
      nodes: [
        {
          id: 'src',
          label: 'EOG',
          x: 0.1,
          y: 0.5,
          kind: 'source',
          detail: 'Electrode input',
        },
      ],
      edges: [],
      meta: {
        title: 'NeuroSpeak',
        narration: 'A blink is a very small sentence.',
        concept: false,
      },
    };

    expect(parseArchData(sample).meta.title).toBe('NeuroSpeak');
    await expect(loadArchitecture('../etc/passwd')).rejects.toThrow('Invalid architecture id');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(sample), { status: 200 })),
    );
    const loaded = await loadArchitecture('neurospeak');
    expect(loaded.nodes).toHaveLength(1);
  });

  it('rejects out-of-range coordinates, duplicate node ids, and dangling edges', () => {
    const baseMeta = { title: 'Test', narration: 'Line' };

    expect(() =>
      parseArchData({
        nodes: [{ id: 'a', label: 'A', x: 1.2, y: 0.5, kind: 'source', detail: 'x' }],
        edges: [],
        meta: baseMeta,
      }),
    ).toThrow('expected finite number in [0, 1]');

    expect(() =>
      parseArchData({
        nodes: [
          { id: 'a', label: 'A', x: 0.1, y: 0.5, kind: 'source', detail: 'x' },
          { id: 'a', label: 'A2', x: 0.2, y: 0.5, kind: 'process', detail: 'y' },
        ],
        edges: [],
        meta: baseMeta,
      }),
    ).toThrow('Duplicate node id');

    expect(() =>
      parseArchData({
        nodes: [{ id: 'a', label: 'A', x: 0.1, y: 0.5, kind: 'source', detail: 'x' }],
        edges: [{ from: 'a', to: 'missing', animated: true }],
        meta: baseMeta,
      }),
    ).toThrow('Dangling edge.to');
  });
});
