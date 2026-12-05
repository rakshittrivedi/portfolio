import { afterEach, describe, expect, it, vi } from 'vitest';
import { isAlreadyBoarded } from '../src/components/Loader/Loader';

describe('M2-T02 Loader helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('isAlreadyBoarded returns true only when sessionStorage boarded=true', () => {
    expect(isAlreadyBoarded()).toBe(false);

    vi.stubGlobal('sessionStorage', {
      getItem: vi.fn((key: string) => (key === 'boarded' ? 'true' : null)),
    });
    expect(isAlreadyBoarded()).toBe(true);

    vi.stubGlobal('sessionStorage', {
      getItem: vi.fn(() => 'false'),
    });
    expect(isAlreadyBoarded()).toBe(false);
  });

  it('isAlreadyBoarded handles restricted sessionStorage errors safely', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('SecurityError');
      },
    });
    expect(isAlreadyBoarded()).toBe(false);
  });
});
