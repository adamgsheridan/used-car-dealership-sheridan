import { createUser, findUserByEmail, verifyPassword } from '../models/users.js';
import { validateSignup, normalizeEmail } from '../utils/authValidation.js';

const EMPTY_SIGNUP_VALUES = { firstName: '', lastName: '', email: '' };

// Starts a fresh session for the user. A new session id is issued at login so
// that an id someone else knew before login cannot be used afterwards.
function startSession(req, user) {
    return new Promise((resolve, reject) => {
        req.session.regenerate((err) => {
            if (err) return reject(err);

            req.session.user = user;
            req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
        });
    });
}

export function showSignupForm(req, res) {
    res.render('forms/signup', { errors: [], values: EMPTY_SIGNUP_VALUES });
}

export async function handleSignup(req, res, next) {
    try {
        const { errors, data, formValues } = validateSignup(req.body);

        if (errors.length === 0 && await findUserByEmail(data.email)) {
            errors.push('An account with that email already exists.');
        }

        if (errors.length > 0) {
            return res.status(400).render('forms/signup', { errors, values: formValues });
        }

        let user;
        try {
            user = await createUser(data);
        } catch (err) {
            // Two sign-ups with the same email at the same moment.
            if (err.code === '23505') {
                return res.status(400).render('forms/signup', {
                    errors: ['An account with that email already exists.'],
                    values: formValues
                });
            }
            throw err;
        }

        await startSession(req, user);

        res.redirect('/');
    } catch (err) {
        next(err);
    }
}

export function showLoginForm(req, res) {
    res.render('forms/login', { error: null, email: '' });
}

export async function handleLogin(req, res, next) {
    try {
        const email = normalizeEmail(req.body.email);
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        if (!email || !password) {
            return res.status(400).render('forms/login', { error: 'Email and password are required.', email });
        }

        const user = await findUserByEmail(email);

        // The same message for an unknown email and a wrong password, so the
        // form does not reveal which emails have accounts.
        if (!user || !(await verifyPassword(password, user.password_hash))) {
            return res.status(401).render('forms/login', { error: 'Invalid email or password.', email });
        }

        await startSession(req, {
            id: user.id,
            first_name: user.first_name,
            last_name: user.last_name,
            email: user.email,
            role: user.role
        });

        res.redirect('/');
    } catch (err) {
        next(err);
    }
}

export function handleLogout(req, res, next) {
    req.session.destroy((err) => {
        if (err) return next(err);
        res.clearCookie('dealership.sid');
        res.redirect('/');
    });
}
