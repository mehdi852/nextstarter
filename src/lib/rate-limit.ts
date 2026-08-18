import "server-only";

import { headers } from "next/headers";

/**
 * Reusable, dependency-free rate limiter (Phase 13).
 *
 * A per-key **token bucket**: each key starts with `limit` tokens (the burst
 * size) that refill continuously over `windowMs`. Every allowed request spends
 * one token; when the bucket is empty the request is throttled and the caller is
 * told how long to wait for the next token.
 *
 * The backing store is intentionally an in-process `Map`: a solid default for a
 * single instance and for local dev, with zero infra. This is the SEAM Phase 16
 * hardens — swap the `store` for a shared backend (e.g. Upstash/Redis) behind
 * the same `rateLimit()` signature and every call site (the contact form now,
 * auth + webhook endpoints later) keeps working unchanged. It is process-local,
 * so limits reset on restart and are not shared across instances (acceptable for
 * a starter; the distributed store is Phase 16's job).
 */

export interface RateLimitOptions {
  /** Maximum requests per `windowMs`. Also the burst capacity. */
  limit: number;
  /** Rolling window, in milliseconds, over which `limit` tokens refill. */
  windowMs: number;
}

export interface RateLimitResult {
  /** Whether this request is permitted. */
  ok: boolean;
  /** The configured limit (echoed for headers / telemetry). */
  limit: number;
  /** Whole tokens remaining after this check. */
  remaining: number;
  /** Milliseconds until at least one token is available again (0 when `ok`). */
  retryAfterMs: number;
}

interface Bucket {
  /** Fractional tokens currently available. */
  tokens: number;
  /** Timestamp (ms) of the last refill. */
  updatedAt: number;
}

const store = new Map<string, Bucket>();

/** Safety cap so a flood of distinct keys can't grow the map without bound. */
const MAX_KEYS = 20_000;
/** Buckets idle longer than this have fully refilled and carry no state. */
const IDLE_EVICT_MS = 60 * 60 * 1000;

function sweep(now: number): void {
  for (const [key, bucket] of store) {
    if (now - bucket.updatedAt > IDLE_EVICT_MS) store.delete(key);
  }
}

/**
 * Core token-bucket check. Pure and synchronous (no request context) so it is
 * usable from scripts/tests too. Phase 16 may replace the internals with an
 * async distributed store — call sites should prefer `rateLimit()` below, which
 * is already async, so that swap stays transparent.
 */
export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
): RateLimitResult {
  const { limit, windowMs } = options;
  const now = Date.now();

  if (store.size > MAX_KEYS) sweep(now);

  const refillPerMs = limit / windowMs;
  const existing = store.get(key);

  // Start full for a never-seen key; otherwise refill by elapsed time.
  let tokens = limit;
  if (existing) {
    const elapsed = now - existing.updatedAt;
    tokens = Math.min(limit, existing.tokens + elapsed * refillPerMs);
  }

  if (tokens >= 1) {
    tokens -= 1;
    store.set(key, { tokens, updatedAt: now });
    return {
      ok: true,
      limit,
      remaining: Math.floor(tokens),
      retryAfterMs: 0,
    };
  }

  // Empty bucket — report how long until one whole token refills.
  store.set(key, { tokens, updatedAt: now });
  return {
    ok: false,
    limit,
    remaining: 0,
    retryAfterMs: Math.ceil((1 - tokens) / refillPerMs),
  };
}

/** Best-effort client IP from a resolved Headers object (pure). */
export function ipFromHeaders(h: Headers): string | null {
  const forwardedFor = h.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

/** Best-effort client IP from the incoming request (awaits `headers()`). */
export async function getClientIp(): Promise<string | null> {
  try {
    return ipFromHeaders(await headers());
  } catch {
    // Called outside a request scope (script/seed) — no headers.
    return null;
  }
}

export interface RateLimitRequestOptions extends RateLimitOptions {
  /** Endpoint namespace so different surfaces don't share a bucket (e.g. "contact"). */
  name: string;
  /**
   * Stable identifier to key on (e.g. a signed-in user id). When omitted, the
   * client IP is used — keeping the limit "per IP / per session".
   */
  identifier?: string | null;
}

/**
 * Request-aware rate limit. Derives the key from `name` + (`identifier` or the
 * client IP) and applies the token bucket. Async at the boundary so Phase 16 can
 * swap in a distributed store without touching callers.
 */
export async function rateLimit(
  options: RateLimitRequestOptions,
): Promise<RateLimitResult> {
  const identifier = options.identifier ?? (await getClientIp()) ?? "unknown";
  return checkRateLimit(`${options.name}:${identifier}`, {
    limit: options.limit,
    windowMs: options.windowMs,
  });
}
