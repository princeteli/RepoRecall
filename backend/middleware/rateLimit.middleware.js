/**
 * Simple in-memory IP-based rate limiter middleware for auth endpoints.
 * @param {object} options
 * @param {number} [options.windowMs=900000] Time window in ms (default 15 min)
 * @param {number} [options.max=20] Max requests per window per IP
 */
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 20,
} = {}) => {
  const hits = new Map();

  // Periodically prune expired entries to prevent unbounded memory growth
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) {
        hits.delete(key);
      }
    }
  }, windowMs);
  cleanupTimer.unref?.();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = hits.get(ip);

    if (!record || now >= record.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      const retryAfterSec = Math.ceil((record.resetAt - now) / 1000);
      res.set("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        msg: "Too many requests, please try again later.",
      });
    }

    record.count += 1;
    return next();
  };
};
