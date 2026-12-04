/**
 * Rate-limit stub for M0; replaced with Workers KV per-IP counters in M10.
 */
export async function checkRateLimit(_ip: string): Promise<{ allowed: boolean }> {
  return { allowed: true };
}
