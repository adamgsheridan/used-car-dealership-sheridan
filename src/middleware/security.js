const isProduction = process.env.NODE_ENV === 'production';

export function securityHeaders(req, res, next) {
    res.set({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        'Content-Security-Policy': "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'"
    });

    if (isProduction) {
        res.set('Strict-Transport-Security', 'max-age=15552000');
    }

    next();
}

// Browsers say which site a form was sent from. A form submitted from a
// different site is refused, which blocks cross-site request forgery
// (the session cookie is also SameSite=Lax, which blocks it a second way).
export function sameOriginPosts(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }

    const origin = req.get('origin');

    if (!origin) {
        return next();
    }

    try {
        if (new URL(origin).host === req.get('host')) {
            return next();
        }
    } catch {
        // An origin that is not a web address is treated as foreign.
    }

    const err = new Error('Cross-site request blocked');
    err.status = 403;
    next(err);
}
