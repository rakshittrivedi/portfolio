import { describe, expect, it } from 'vitest';
import { SHELF_PLAQUES } from '../src/components/Workshop/plaques';

describe('M4-T03 Workshop shelf plaques', () => {
  it('defines exact text for non-interactive Mentaify and Prashikshan plaques', () => {
    expect(SHELF_PLAQUES).toEqual([
      {
        id: 'mentaify',
        text: 'Mentaify — AI student wellness app · SIH 2025',
      },
      {
        id: 'prashikshan',
        text: 'Prashikshan — Smart India Hackathon · ~1,000 active users',
      },
    ]);
  });
});
