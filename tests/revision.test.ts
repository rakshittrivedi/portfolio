import { describe, expect, it } from 'vitest';
import { applyRevisionRootAttributes, getActiveRevision, isR1Enabled } from '../src/lib/revision';

describe('R1-T05 / Unified R1 active revision', () => {
  it('defaults to r1 when VITE_REV is unset', () => {
    expect(getActiveRevision(undefined)).toBe('r1');
    expect(getActiveRevision('')).toBe('r1');
    expect(isR1Enabled(undefined)).toBe(true);
  });

  it('reverts cleanly to m4 only when VITE_REV=m4', () => {
    expect(getActiveRevision('m4')).toBe('m4');
    expect(isR1Enabled('m4')).toBe(false);
  });

  it('sets and clears root dataset attributes safely', () => {
    const mockRoot = { dataset: {} as Record<string, string> };
    const mockDoc = { documentElement: mockRoot } as unknown as Document;

    expect(applyRevisionRootAttributes(mockDoc, undefined)).toBe('r1');
    expect(mockRoot.dataset.rev).toBe('r1');
    expect(mockRoot.dataset.typeSystem).toBe('barlow-newsreader');

    expect(applyRevisionRootAttributes(mockDoc, 'm4')).toBe('m4');
    expect(mockRoot.dataset.rev).toBeUndefined();
    expect(mockRoot.dataset.typeSystem).toBeUndefined();
  });
});
