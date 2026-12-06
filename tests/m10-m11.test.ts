import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import kbRaw from '../content/navigator-kb.json';
import { CONTACT_LINKS, parseEpilogueLine } from '../src/components/Epilogue/Epilogue';
import { SPIDERMAN_FOOTNOTE } from '../src/components/Footer/Footer';
import {
  formatCharCounter,
  NAVIGATOR_CHIPS,
  NAVIGATOR_DISCLAIMER,
  parseNavigateDirective,
} from '../src/components/Navigator/Navigator';
import { shouldRenderSoundToggle } from '../src/components/Sound/Sound';
import worker from '../worker/src/index';
import { retrieveAnswer, type KBEntry } from '../worker/src/kb-retrieval';
import { checkRateLimit, type KVNamespaceLike } from '../worker/src/rate-limit';

function createMemoryKv(): KVNamespaceLike {
  const store = new Map<string, string>();
  return {
    async get(key) {
      return store.get(key) ?? null;
    },
    async put(key, value) {
      store.set(key, value);
    },
  };
}

describe('M10 Navigator Worker, Rate Limit, Retrieval & UI + M11 Epilogue, Sound, Footer', () => {
  const kb = kbRaw as KBEntry[];

  it('performs deterministic Tier-3 KB retrieval including navigation actions and off-topic fallback', () => {
    const who = retrieveAnswer('Who is Rakshit?', kb);
    expect(who.matchedId).toBe('who');
    expect(who.answer).toContain('Rakshit Trivedi');

    const ns = retrieveAnswer('Tell me about NeuroSpeak', kb);
    expect(ns.matchedId).toBe('neurospeak');
    expect(ns.action).toEqual({ navigate: 'neurospeak' });

    const off = retrieveAnswer('What is the price of onions on Mars?', kb);
    expect(off.matchedId).toBe('off-topic');
  });

  it('enforces Workers KV per-IP rate limit (20/min allowed, 21st blocked, resets after 60s)', async () => {
    const kv = createMemoryKv();
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 20; i++) {
      const r = await checkRateLimit('203.0.113.55', kv, t0 + i * 100);
      expect(r.allowed).toBe(true);
    }
    const blocked = await checkRateLimit('203.0.113.55', kv, t0 + 30_000);
    expect(blocked.allowed).toBe(false);

    const reset = await checkRateLimit('203.0.113.55', kv, t0 + 65_000);
    expect(reset.allowed).toBe(true);
  });

  it('routes POST /chat: validates Turnstile (403), length <= 500 (400), and falls back to Tier 3 on AI quota 3036', async () => {
    const badTokenReq = new Request('https://example.workers.dev/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Who is Rakshit?', turnstileToken: '' }),
    });
    const res403 = await worker.fetch(badTokenReq, { TURNSTILE_SECRET: 'sec' });
    expect(res403.status).toBe(403);

    // Valid Turnstile via mocked global fetch -> test length > 500 => 400
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ success: true }), { status: 200 })) as typeof fetch;

    try {
      const tooLongReq = new Request('https://example.workers.dev/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'x'.repeat(501), turnstileToken: 'ok' }),
      });
      const res400 = await worker.fetch(tooLongReq, { TURNSTILE_SECRET: 'sec' });
      expect(res400.status).toBe(400);

      // Workers AI quota error 3036 -> falls through cleanly to Tier 3 KB retrieval
      const fallbackReq = new Request('https://example.workers.dev/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Tell me about NeuroSpeak', turnstileToken: 'ok' }),
      });
      const res200 = await worker.fetch(fallbackReq, {
        TURNSTILE_SECRET: 'sec',
        AI: {
          run: async () => {
            throw new Error('3036 quota exhausted');
          },
        },
      });
      expect(res200.status).toBe(200);
      const data = (await res200.json()) as {
        answer: string;
        tier: number;
        action?: { navigate: string };
      };
      expect(data.tier).toBe(3);
      expect(data.action).toEqual({ navigate: 'neurospeak' });
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('validates Navigator UI constants, navigate directive parser, and char counter', () => {
    expect(NAVIGATOR_DISCLAIMER).toBe(
      'AI answers about Rakshit, based on his portfolio notes. It can be wrong.',
    );
    expect(NAVIGATOR_CHIPS).toHaveLength(5);
    expect(formatCharCounter(100)).toBe('400 / 500');
    expect(
      parseNavigateDirective('Heading to Workshop now. {"action":"navigate","target":"workshop"}'),
    ).toEqual({
      cleanText: 'Heading to Workshop now.',
      directive: { action: 'navigate', target: 'workshop' },
    });
  });

  it('verifies Epilogue story parsing, Sound toggle guards, Footer links, and Spider-Man footnote', () => {
    const story = readFileSync(path.resolve(process.cwd(), 'content/story.md'), 'utf-8');
    expect(parseEpilogueLine(story)).toBe("Just be kind. That's all.");

    expect(shouldRenderSoundToggle(undefined, false)).toBe(false);
    expect(shouldRenderSoundToggle('/assets/ambient.mp3', true)).toBe(false);
    expect(shouldRenderSoundToggle('/assets/ambient.mp3', false)).toBe(true);

    expect(CONTACT_LINKS.map((l) => l.label)).toEqual(['Email', 'LinkedIn', 'GitHub']);
    expect(SPIDERMAN_FOOTNOTE).toContain('Spider-Man is a Marvel character');
  });
});
