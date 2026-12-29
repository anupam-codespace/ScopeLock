/**
 * Lightweight per-caller sliding-window rate limiter for AI endpoints.
 * shortcut: in-memory Map resets on cold start/multi-instance scale; swap to Upstash/Redis for multi-node prod.
 */
const buckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests = 15,
  windowMs = 60_000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (hits.length >= maxRequests) {
    const oldest = hits[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    buckets.set(key, hits);
    return { allowed: false, retryAfterSec };
  }
  hits.push(now);
  buckets.set(key, hits);
  return { allowed: true, retryAfterSec: 0 };
}
