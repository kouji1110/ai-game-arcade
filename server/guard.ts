/** Small checks in front of every write to the API. Nothing here is stored. */

export interface RateLimiter {
  /** True when `key` may write now; counts the write. */
  take(key: string, now?: number): boolean;
  size(): number;
}

/** Fixed-window counter per key, kept in memory only. */
export function createRateLimiter(opts: { limit: number; windowMs: number; maxKeys?: number }): RateLimiter {
  const { limit, windowMs, maxKeys = 10_000 } = opts;
  let windows = new Map<string, { start: number; count: number }>();
  return {
    take(key, now = Date.now()) {
      if (windows.size >= maxKeys) {
        windows = new Map([...windows].filter(([, w]) => now - w.start < windowMs));
      }
      const current = windows.get(key);
      const fresh = !current || now - current.start >= windowMs;
      const next = fresh ? { start: now, count: 1 } : { start: current.start, count: current.count + 1 };
      windows.set(key, next);
      return next.count <= limit;
    },
    size: () => windows.size,
  };
}

/** Writes must come from a page of this site (blocks other sites posting through a visitor). */
export function sameOrigin(origin: string | undefined, host: string | undefined): boolean {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * nginx passes the visitor's address in X-Real-IP (the container listens on 127.0.0.1 only).
 * It is used for rate limits in memory and must never be written to the database or logs.
 */
export function clientKey(realIp: string | undefined): string {
  return realIp || 'local';
}
