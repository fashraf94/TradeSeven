/**
 * Simple in-memory rate limiter for Vercel serverless functions
 *
 * Note: This resets on cold starts, but still provides protection
 * against rapid abuse within a function instance's lifetime.
 *
 * For production, consider using Vercel Edge Config or Upstash Redis
 * for distributed rate limiting across serverless instances.
 */

const rateLimitMap = new Map();

/**
 * Counts kept by name (`options.bucket`), each in a map of its own, beside the shared one above. A caller that names
 * one is ANSWERED from it: its limit is judged against that count alone. Its request is still counted in the shared
 * count first, exactly as before the option existed, so every caller that names none sees the counts it always saw.
 * The research route names two, so an address's reads and its writes are each judged on their own count (the
 * founder's ruling of 23 Dec 2026). Names come from code, never from a request.
 */
const ownCounts = new Map();

/** The named count's own map, or null for a caller that names none (anything but a non-empty string is no name). */
function ownCountsOf(bucket) {
  if (typeof bucket !== 'string' || bucket.length === 0) return null;
  if (!ownCounts.has(bucket)) ownCounts.set(bucket, new Map());
  return ownCounts.get(bucket);
}

/** One request counted in a named count: the shared count's own steps, on that count's map. */
function countInOwn(counts, clientIP, now, windowStart) {
  let record = counts.get(clientIP);
  if (!record || record.windowStart < windowStart) {
    record = { windowStart: now, count: 0 };
  }
  record.count++;
  counts.set(clientIP, record);
  if (Math.random() < 0.01) {
    for (const [ip, rec] of counts.entries()) {
      if (rec.windowStart < windowStart) {
        counts.delete(ip);
      }
    }
  }
  return record;
}

/**
 * Check if request should be rate limited
 * @param {Request} req - The incoming request
 * @param {Object} options - Configuration options
 * @param {number} options.limit - Max requests per window (default: 60)
 * @param {number} options.windowMs - Time window in ms (default: 60000 = 1 minute)
 * @param {string} [options.bucket] - A count of its own to be judged on, by name (default: none, the shared count)
 * @returns {Object} { allowed, remaining, resetAt, clientIP }
 */
export function rateLimit(req, { limit = 60, windowMs = 60000, bucket } = {}) {
  // Get client identifier from various headers
  const clientIP =
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.headers['x-real-ip'] ||
    req.socket?.remoteAddress ||
    'unknown';

  const now = Date.now();
  const windowStart = now - windowMs;

  // Get or create client record
  let record = rateLimitMap.get(clientIP);
  if (!record || record.windowStart < windowStart) {
    record = { windowStart: now, count: 0 };
  }

  record.count++;
  rateLimitMap.set(clientIP, record);

  // Periodic cleanup (1% chance each request to avoid memory leaks)
  if (Math.random() < 0.01) {
    for (const [ip, rec] of rateLimitMap.entries()) {
      if (rec.windowStart < windowStart) {
        rateLimitMap.delete(ip);
      }
    }
  }

  // A caller that names a count of its own is answered from that count. The request has been counted above all the
  // same, as it always was.
  const own = ownCountsOf(bucket);
  if (own) record = countInOwn(own, clientIP, now, windowStart);

  const allowed = record.count <= limit;
  const remaining = Math.max(0, limit - record.count);
  const resetAt = record.windowStart + windowMs;

  return { allowed, remaining, resetAt, clientIP };
}

/**
 * Apply rate limit headers and return 429 response if exceeded
 * @param {Request} req - The incoming request
 * @param {Response} res - The response object
 * @param {Object} options - Rate limit configuration
 * @param {number} options.limit - Max requests per window (default: 60)
 * @param {number} options.windowMs - Time window in ms (default: 60000)
 * @param {string} [options.bucket] - A count of its own to be judged on, by name (default: none, the shared count)
 * @returns {boolean} True if request was blocked (caller should return), false if allowed
 */
export function applyRateLimit(req, res, options = {}) {
  const { limit = 60, windowMs = 60000, bucket } = options;
  const result = rateLimit(req, { limit, windowMs, bucket });

  // Add rate limit headers to all responses
  res.setHeader('X-RateLimit-Limit', limit);
  res.setHeader('X-RateLimit-Remaining', result.remaining);
  res.setHeader('X-RateLimit-Reset', Math.ceil(result.resetAt / 1000));

  if (!result.allowed) {
    const retryAfter = Math.ceil((result.resetAt - Date.now()) / 1000);
    res.setHeader('Retry-After', retryAfter);
    res.status(429).json({
      success: false,
      error: 'Rate limit exceeded',
      message: `Too many requests. Please try again in ${retryAfter} seconds.`,
      retryAfter
    });
    return true; // Indicates request was blocked
  }

  return false; // Indicates request is allowed
}

/**
 * Get current rate limit status for a client without incrementing
 * Useful for debugging or status endpoints
 */
export function getRateLimitStatus(req, { limit = 60, windowMs = 60000 } = {}) {
  const clientIP =
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.headers['x-real-ip'] ||
    'unknown';

  const now = Date.now();
  const windowStart = now - windowMs;

  const record = rateLimitMap.get(clientIP);
  if (!record || record.windowStart < windowStart) {
    return { count: 0, remaining: limit, resetAt: now + windowMs };
  }

  return {
    count: record.count,
    remaining: Math.max(0, limit - record.count),
    resetAt: record.windowStart + windowMs
  };
}
