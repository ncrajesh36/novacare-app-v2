const buckets = new Map()
const MAX_BUCKETS = 2_000

/**
 * Simple fixed-window rate limiter (per process).
 * @returns {{ ok: true } | { ok: false, retryAfterSec: number }}
 */
export function checkRateLimit(key, { limit, windowMs }) {
  const now = Date.now()
  let bucket = buckets.get(key)

  if (!bucket || now - bucket.windowStart >= windowMs) {
    bucket = { windowStart: now, count: 0 }
    buckets.set(key, bucket)
  }

  if (buckets.size > MAX_BUCKETS) {
    const oldest = buckets.keys().next().value
    buckets.delete(oldest)
  }

  if (bucket.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.windowStart + windowMs - now) / 1000))
    return { ok: false, retryAfterSec }
  }

  bucket.count += 1
  return { ok: true }
}
