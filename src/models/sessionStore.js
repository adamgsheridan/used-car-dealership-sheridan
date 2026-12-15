import session from 'express-session';
import pool from './db.js';

const DEFAULT_LIFETIME_MS = 24 * 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

// Keeps sessions in the database's "session" table so logins survive a
// server restart or a new deploy (the default store forgets them).
export class PgSessionStore extends session.Store {
    constructor() {
        super();

        const cleanup = setInterval(() => this.removeExpired(), CLEANUP_INTERVAL_MS);
        cleanup.unref();
    }

    get(sid, callback) {
        pool.query('SELECT sess FROM session WHERE sid = $1 AND expire > NOW()', [sid])
            .then(result => callback(null, result.rows[0]?.sess ?? null))
            .catch(callback);
    }

    set(sid, sess, callback) {
        pool.query(`
            INSERT INTO session (sid, sess, expire)
            VALUES ($1, $2, $3)
            ON CONFLICT (sid) DO UPDATE SET sess = EXCLUDED.sess, expire = EXCLUDED.expire
        `, [sid, JSON.stringify(sess), this.expiryFor(sess)])
            .then(() => callback(null))
            .catch(callback);
    }

    touch(sid, sess, callback) {
        pool.query('UPDATE session SET expire = $2 WHERE sid = $1', [sid, this.expiryFor(sess)])
            .then(() => callback(null))
            .catch(callback);
    }

    destroy(sid, callback) {
        pool.query('DELETE FROM session WHERE sid = $1', [sid])
            .then(() => callback(null))
            .catch(callback);
    }

    expiryFor(sess) {
        return sess.cookie?.expires
            ? new Date(sess.cookie.expires)
            : new Date(Date.now() + DEFAULT_LIFETIME_MS);
    }

    removeExpired() {
        pool.query('DELETE FROM session WHERE expire < NOW()')
            .catch(err => console.error('Could not remove expired sessions:', err.message));
    }
}
