/**
 * Tiny in-memory sliding-window rate limiter.
 * Good enough for a single-container demo; not a distributed limiter.
 */
const g = globalThis as unknown as { __atomsRateLimit?: Map<string, number[]> };

function buckets(): Map<string, number[]> {
  if (!g.__atomsRateLimit) g.__atomsRateLimit = new Map();
  return g.__atomsRateLimit;
}

export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000,
): { ok: boolean; retryAfterMs: number } {
  const map = buckets();
  const now = Date.now();
  const cutoff = now - windowMs;
  const list = (map.get(key) ?? []).filter((t) => t > cutoff);
  if (list.length >= limit) {
    map.set(key, list);
    return { ok: false, retryAfterMs: Math.max(0, list[0] + windowMs - now) };
  }
  list.push(now);
  map.set(key, list);
  // Opportunistic cleanup so the map cannot grow without bound.
  if (map.size > 5000) {
    for (const [k, v] of map) {
      if (!v.length || v[v.length - 1] <= cutoff) map.delete(k);
    }
  }
  return { ok: true, retryAfterMs: 0 };
}

export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim().slice(0, 64);
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim().slice(0, 64);
  return "local";
}
