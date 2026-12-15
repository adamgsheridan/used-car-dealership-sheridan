import { findUserById } from '../models/users.js';

// Role changes and deleted accounts take effect on the next request, not
// when the session expires: the saved role is refreshed from the database.
// Returns the session user, or null if nobody is logged in (or the account
// no longer exists, in which case the session is ended).
async function getCurrentUser(req) {
    const sessionUser = req.session.user;

    if (!sessionUser) {
        return null;
    }

    const current = await findUserById(sessionUser.id);

    if (!current) {
        await new Promise(resolve => req.session.destroy(resolve));
        return null;
    }

    // Update in place so the navigation (which shares this object) matches.
    sessionUser.role = current.role;
    sessionUser.first_name = current.first_name;
    sessionUser.last_name = current.last_name;

    return sessionUser;
}

export async function isLoggedIn(req, res, next) {
    try {
        const user = await getCurrentUser(req);

        if (!user) {
            return res.redirect('/login');
        }

        next();
    } catch (err) {
        next(err);
    }
}

export async function isEmployee(req, res, next) {
    try {
        const user = await getCurrentUser(req);

        if (!user) {
            return res.redirect('/login');
        }

        if (!['employee', 'admin'].includes(user.role)) {
            return res.status(403).render('errors/403');
        }

        next();
    } catch (err) {
        next(err);
    }
}

export async function isAdmin(req, res, next) {
    try {
        const user = await getCurrentUser(req);

        if (!user) {
            return res.redirect('/login');
        }

        if (user.role !== 'admin') {
            return res.status(403).render('errors/403');
        }

        next();
    } catch (err) {
        next(err);
    }
}
