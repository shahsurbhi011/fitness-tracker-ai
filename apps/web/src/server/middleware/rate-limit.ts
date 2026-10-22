import { errors } from '../http/errors';

/**
 * Fixed-window rate limiter (Packet 002 §9.4-N).
 *
 * NOTE: in-memory and per-instance. This is the initial implementation; a
 * shared store (Postgres/edge) is required before horizontal scaling so limits
 * hold across instances. Used only for unauthenticated abuse-prone endpoints
 * (login, password reset, register).
 */
interface Window {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Window>();

export function enforceRateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now >= bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (bucket.count >= limit) {
    throw errors.rateLimited();
  }
  bucket.count += 1;
}

/** Test-only: clear all rate-limit state between cases. */
export function resetRateLimits(): void {
  buckets.clear();
}
