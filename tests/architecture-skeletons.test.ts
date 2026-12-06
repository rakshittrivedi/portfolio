import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadArchitecture, parseArchData, type ArchData } from '../src/lib/content';

import neurospeakJson from '../content/architectures/neurospeak.json';
import eegRlJson from '../content/architectures/eeg-rl.json';
import stockJson from '../content/architectures/stock.json';
import lendiqJson from '../content/architectures/lendiq.json';
import urbaniqJson from '../content/architectures/urbaniq.json';
import geoaiJson from '../content/architectures/geoai.json';

const ARCH_IDS = [
  { id: 'neurospeak', concept: false, data: neurospeakJson as ArchData },
  { id: 'eeg-rl', concept: false, data: eegRlJson as ArchData },
  { id: 'stock', concept: true, data: stockJson as ArchData },
  { id: 'lendiq', concept: true, data: lendiqJson as ArchData },
  { id: 'urbaniq', concept: true, data: urbaniqJson as ArchData },
  { id: 'geoai', concept: true, data: geoaiJson as ArchData },
] as const;

describe('M1-T07 architecture skeleton JSON files', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('validates all six architecture skeletons against ArchData schema and concept flags', () => {
    for (const entry of ARCH_IDS) {
      const parsed = parseArchData(entry.data);
      expect(parsed.meta.title.length).toBeGreaterThan(0);
      expect(parsed.meta.narration.length).toBeGreaterThan(0);
      expect(parsed.meta.concept).toBe(entry.concept);
      expect(parsed.nodes.length).toBeGreaterThanOrEqual(4);
      expect(parsed.edges.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('loads each architecture via loadArchitecture(id) without throwing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        const filePath = path.resolve(process.cwd(), input.replace(/^\//, ''));
        return new Response(readFileSync(filePath, 'utf-8'), { status: 200 });
      }),
    );

    for (const entry of ARCH_IDS) {
      const loaded = await loadArchitecture(entry.id);
      expect(loaded.meta.title).toBe(entry.data.meta.title);
    }
  });
});
