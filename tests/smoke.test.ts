import { describe, expect, it, vi } from 'vitest';
import { SITE_TITLE, mountApp } from '../src/main';

interface StubNode {
  tag: string;
  id: string;
  className: string;
  textContent: string;
  children: StubNode[];
  append: (...nodes: StubNode[]) => void;
  replaceChildren: (...nodes: StubNode[]) => void;
}

function createStubElement(tag: string): StubNode {
  const node: StubNode = {
    tag,
    id: '',
    className: '',
    textContent: '',
    children: [],
    append(...nodes: StubNode[]) {
      node.children.push(...nodes);
    },
    replaceChildren(...nodes: StubNode[]) {
      node.children = [...nodes];
    },
  };
  return node;
}

describe('M0-T01 smoke test', () => {
  it('exports the expected site title', () => {
    expect(SITE_TITLE).toBe('Signal Express — Rakshit Trivedi');
  });

  it('safely no-ops when mount root is null', () => {
    expect(() => mountApp(null)).not.toThrow();
  });

  it('mounts semantic main landmark and heading safely via DOM APIs', () => {
    const root = createStubElement('div');
    const stubDoc = {
      createElement: (tag: string) => createStubElement(tag),
      querySelector: () => null,
    };

    vi.stubGlobal('document', stubDoc);
    try {
      mountApp(root as unknown as HTMLElement);
    } finally {
      vi.unstubAllGlobals();
    }

    expect(root.children).toHaveLength(1);
    const main = root.children[0];
    expect(main?.tag).toBe('main');
    expect(main?.id).toBe('main-content');
    expect(main?.className).toBe('signal-express-shell');
    expect(main?.children.map((c) => [c.tag, c.textContent])).toEqual([
      ['h1', 'Signal Express'],
      ['p', 'Track laid. Boarding opens soon.'],
    ]);
  });
});
