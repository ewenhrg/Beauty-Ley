import { headers } from "next/headers";

/**
 * Fixed-window counter kept in memory. On serverless each warm instance keeps
 * its own count, so this slows brute force and spam down rather than giving a
 * hard global cap — enough for a salon site without an extra service.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

function sweep(now: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // Still full (many live keys): drop the oldest entries rather than grow forever.
  if (buckets.size >= MAX_KEYS) {
    const excess = buckets.size - MAX_KEYS / 2;
    let removed = 0;
    for (const key of buckets.keys()) {
      if (removed >= excess) break;
      buckets.delete(key);
      removed += 1;
    }
  }
}

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

/** Counts one hit for `key`; refuses once `limit` hits happened inside `windowMs`. */
export function hit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  bucket.count += 1;
  return { ok: true };
}

/** Forgets a key, e.g. after a successful login. */
export function reset(key: string) {
  buckets.delete(key);
}

/** Client IP as set by the hosting proxy (Vercel fills `x-forwarded-for`). */
export function clientIpFrom(source: Headers) {
  const forwarded = source.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || source.get("x-real-ip")?.trim() || "unknown";
}

/** Same as `clientIpFrom`, for server actions where there is no Request. */
export async function clientIp() {
  return clientIpFrom(await headers());
}
