import { describe, expect, it } from 'vitest';
import { applyRevisionRootAttributes, getActiveRevision, isR1Enabled } from '../src/lib/revision';

describe('R1-T05 VITE_REV feature gate', () => {
  it('defaults to m4 when VITE_REV is unset', () => {
    expect(getActiveRevision(undefined)).toBe('m4');
    expect(getActiveRevision('')).toBe('m4');
    expect(getActiveRevision('false')).toBe('m4');
    expect(isR1Enabled(undefined)).toBe(false);
  });

  it('activates r1 strictly when VITE_REV equals r1', () => {
    expect(getActiveRevision('r1')).toBe('r1');
    expect(isR1Enabled('r1')).toBe(true);
  });

  it('sets and clears root dataset attributes safely', () => {
    const mockRoot = { dataset: {} as Record<string, string> };
    const mockDoc = { documentElement: mockRoot } as unknown as Document;

    expect(applyRevisionRootAttributes(mockDoc, 'r1')).toBe('r1');
    expect(mockRoot.dataset.rev).toBe('r1');
    expect(mockRoot.dataset.typeSystem).toBe('barlow-newsreader');

    expect(applyRevisionRootAttributes(mockDoc, undefined)).toBe('m4');
    expect(mockRoot.dataset.rev).toBeUndefined();
    expect(mockRoot.dataset.typeSystem).toBeUndefined();
  });
});
