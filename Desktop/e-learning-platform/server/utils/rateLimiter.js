const createRateLimiter = ({
    windowMs = 15 * 60 * 1000,
    maxRequests = 10,
    keyFn = (req) => req.ip || "unknown",
    message = "Too many requests. Please wait and try again."
}) => {
    const hits = new Map();

    // Clean expired entries periodically to prevent unbounded memory growth
    const timer = setInterval(() => {
        const now = Date.now();
        for (const [key, timestamps] of hits.entries()) {
            const recent = timestamps.filter((ts) => now - ts < windowMs);
            if (recent.length === 0) {
                hits.delete(key);
            } else {
                hits.set(key, recent);
            }
        }
    }, Math.max(windowMs, 60 * 1000));
    if (typeof timer.unref === "function") {
        timer.unref();
    }

    return (req, res, next) => {
        const now = Date.now();
        const key = String(keyFn(req) || "unknown");
        const existing = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

        if (existing.length >= maxRequests) {
            const oldest = existing[0];
            const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
            res.setHeader("Retry-After", String(retryAfterSeconds));
            return res.status(429).json({
                message,
                retryAfterSeconds
            });
        }

        existing.push(now);
        hits.set(key, existing);
        return next();
    };
};

module.exports = { createRateLimiter };
