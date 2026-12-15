const ERROR_VIEWS = {
    400: 'errors/400',
    403: 'errors/403',
    404: 'errors/404',
    413: 'errors/400',
    429: 'errors/429'
};

export function notFoundHandler(req, res) {
    res.status(404).render('errors/404');
}

// One place for every error. Problems caused by the visitor get a plain page
// for that problem; everything else is logged here and shown as a generic 500
// page, so details about the server never reach the browser.
export function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    // Errors raised before the session loads have no user yet.
    res.locals.user = req.session?.user || null;

    const status = Number(err.status);

    if (ERROR_VIEWS[status]) {
        return res.status(status === 413 ? 400 : status).render(ERROR_VIEWS[status]);
    }

    console.error(err);
    res.status(500).render('errors/500');
}
