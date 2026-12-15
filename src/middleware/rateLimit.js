// Limits how many requests one visitor (by IP address) can make in a time
// window. Counts are kept in memory, which is enough for a single server.
export function rateLimit({ windowMs, max }) {
    const visitors = new Map();

    const cleanup = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of visitors) {
            if (entry.resetAt <= now) {
                visitors.delete(key);
            }
        }
    }, windowMs);
    cleanup.unref();

    return (req, res, next) => {
        const now = Date.now();
        let entry = visitors.get(req.ip);

        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            visitors.set(req.ip, entry);
        }

        entry.count += 1;

        if (entry.count > max) {
            res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
            const err = new Error('Too many requests');
            err.status = 429;
            return next(err);
        }

        next();
    };
}
