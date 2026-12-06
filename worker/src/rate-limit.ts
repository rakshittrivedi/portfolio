export interface KVNamespaceLike {
  get: (key: string) => Promise<string | null>;
  put: (key: string, value: string, options?: { expirationTtl?: number }) => Promise<void>;
}

interface CounterRecord {
  minute: Array<{ ts: number }>;
  day: Array<{ ts: number }>;
}

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const MINUTE_LIMIT = 20;
const DAY_LIMIT = 200;

/**
 * Per-IP Workers KV sliding rate limiter (`M10-T06`): max 20/min and 200/day.
 * Allows requests cleanly when KV binding is absent (e.g. local health test stub).
 */
export async function checkRateLimit(
  ip: string,
  kv?: KVNamespaceLike,
  nowMs: number = Date.now(),
): Promise<{ allowed: boolean }> {
  if (!kv) {
    return { allowed: true };
  }

  let parsed: CounterRecord = { minute: [], day: [] };
  try {
    const raw = await kv.get(ip);
    if (raw) {
      const candidate = JSON.parse(raw) as Partial<CounterRecord>;
      parsed = {
        minute: Array.isArray(candidate.minute) ? candidate.minute : [],
        day: Array.isArray(candidate.day) ? candidate.day : [],
      };
    }
  } catch {
    parsed = { minute: [], day: [] };
  }

  const minute = parsed.minute.filter((e) => typeof e?.ts === 'number' && nowMs - e.ts < MINUTE_MS);
  const day = parsed.day.filter((e) => typeof e?.ts === 'number' && nowMs - e.ts < DAY_MS);

  if (minute.length >= MINUTE_LIMIT || day.length >= DAY_LIMIT) {
    return { allowed: false };
  }

  const nextRecord: CounterRecord = {
    minute: [...minute, { ts: nowMs }],
    day: [...day, { ts: nowMs }],
  };

  await kv.put(ip, JSON.stringify(nextRecord), { expirationTtl: 86_400 });
  return { allowed: true };
}
