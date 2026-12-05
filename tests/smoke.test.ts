import { afterEach, describe, expect, it, vi } from 'vitest';
import { SITE_TITLE, mountApp } from '../src/main';

interface StubNode {
  tag: string;
  id: string;
  className: string;
  href: string;
  tabIndex: number;
  textContent: string;
  attributes: Record<string, string>;
  children: StubNode[];
  listeners: Record<string, Array<() => void>>;
  style: Record<string, string>;
  setAttribute: (k: string, v: string) => void;
  append: (...nodes: StubNode[]) => void;
  appendChild: (node: StubNode) => StubNode;
  prepend: (...nodes: StubNode[]) => void;
  replaceChildren: (...nodes: StubNode[]) => void;
  remove: () => void;
  addEventListener: (type: string, cb: () => void) => void;
  removeEventListener: (type: string, cb: () => void) => void;
  dispatchEvent: (ev: { type: string }) => boolean;
  querySelector: () => null;
  querySelectorAll: () => StubNode[];
}

function createStubElement(tag: string): StubNode {
  const node: StubNode = {
    tag,
    id: '',
    className: '',
    href: '',
    tabIndex: 0,
    textContent: '',
    attributes: {},
    children: [],
    listeners: {},
    style: {},
    setAttribute(k: string, v: string) {
      node.attributes[k] = v;
    },
    append(...nodes: StubNode[]) {
      node.children.push(...nodes);
    },
    appendChild(child: StubNode) {
      node.children.push(child);
      return child;
    },
    prepend(...nodes: StubNode[]) {
      node.children.unshift(...nodes);
    },
    replaceChildren(...nodes: StubNode[]) {
      node.children = [...nodes];
    },
    remove() {
      // no-op for unit stub
    },
    addEventListener(type: string, cb: () => void) {
      const list = node.listeners[type] ?? [];
      list.push(cb);
      node.listeners[type] = list;
    },
    removeEventListener(type: string, cb: () => void) {
      const list = node.listeners[type] ?? [];
      node.listeners[type] = list.filter((fn) => fn !== cb);
    },
    dispatchEvent(ev: { type: string }) {
      for (const cb of node.listeners[ev.type] ?? []) {
        cb();
      }
      return true;
    },
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  return node;
}

describe('M0-T01 / M2-T05 main app mount and skip link', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('exports the expected site title', () => {
    expect(SITE_TITLE).toBe('Signal Express — Rakshit Trivedi');
  });

  it('safely no-ops when mount root is null', () => {
    expect(mountApp(null)).toBeUndefined();
  });

  it('prepends skip link first and mounts main landmark and loader host', () => {
    const body = createStubElement('body');
    const root = createStubElement('div');
    const stubDoc = {
      body,
      createElement: (tag: string) => createStubElement(tag),
      createElementNS: (_ns: string, tag: string) => createStubElement(tag),
      querySelector: () => null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    vi.stubGlobal('document', stubDoc);
    vi.stubGlobal(
      'CustomEvent',
      class {
        type: string;
        constructor(type: string) {
          this.type = type;
        }
      },
    );

    const cleanup = mountApp(root as unknown as HTMLElement);

    expect(body.children[0]?.tag).toBe('a');
    expect(body.children[0]?.className).toBe('skip-link');
    expect(body.children[0]?.href).toBe('#main-content');
    expect(body.children[0]?.textContent).toBe('Skip to main content');

    expect(root.children.map((c) => c.id || c.className)).toEqual(['main-content', 'loader-host']);
    expect(root.children[0]?.tabIndex).toBe(-1);

    cleanup?.();
  });
});
