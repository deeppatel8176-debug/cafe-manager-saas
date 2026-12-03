const attempts = new Map<string, number[]>();

/**
 * Simple sliding-window rate limiter for authentication actions.
 * Returns { allowed: true } or { allowed: false, retryAfterSeconds }.
 */
export function checkRateLimit(
  key: string,
  maxAttempts: number = 5,
  windowMs: number = 60_000
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (attempts.get(key) || []).filter((t) => t > windowStart);

  if (timestamps.length >= maxAttempts) {
    const oldest = timestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    attempts.set(key, timestamps);
    return { allowed: false, retryAfterSeconds };
  }

  timestamps.push(now);
  attempts.set(key, timestamps);
  return { allowed: true, retryAfterSeconds: 0 };
}
