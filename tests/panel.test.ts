import { describe, expect, it } from 'vitest';
import { getNextTrappedFocusElement, PANEL_FADE_MS } from '../src/components/Workshop/Panel';

describe('M4-T05 Workshop architecture panel container', () => {
  it('uses 400ms panel fade duration', () => {
    expect(PANEL_FADE_MS).toBe(400);
  });

  it('cycles Tab and Shift+Tab cleanly within focusable panel elements', () => {
    const items = ['closeBtn', 'triggerBtn', 'slider'];
    expect(getNextTrappedFocusElement([], 'closeBtn', false)).toBeNull();

    // Forward Tab wraps last -> first
    expect(getNextTrappedFocusElement(items, 'closeBtn', false)).toBe('triggerBtn');
    expect(getNextTrappedFocusElement(items, 'slider', false)).toBe('closeBtn');
    expect(getNextTrappedFocusElement(items, null, false)).toBe('closeBtn');

    // Backward Shift+Tab wraps first -> last
    expect(getNextTrappedFocusElement(items, 'slider', true)).toBe('triggerBtn');
    expect(getNextTrappedFocusElement(items, 'closeBtn', true)).toBe('slider');
    expect(getNextTrappedFocusElement(items, null, true)).toBe('slider');
  });
});
