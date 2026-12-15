import pool from './db.js';
import bcrypt from 'bcrypt';

export async function createUser({ firstName, lastName, email, password }) {
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(`
        INSERT INTO users (first_name, last_name, email, password_hash, role)
        VALUES ($1, $2, $3, $4, 'customer')
        RETURNING id, first_name, last_name, email, role
    `, [firstName, lastName, email.toLowerCase(), hashedPassword]);

    return result.rows[0];
}

export async function findUserByEmail(email) {
    const result = await pool.query(`
        SELECT * FROM users WHERE LOWER(email) = LOWER($1)
    `, [email]);

    return result.rows[0];
}

export async function verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
}
export async function findUserById(id) {
    const result = await pool.query(`
        SELECT id, first_name, last_name, email, role
        FROM users
        WHERE id = $1
    `, [id]);

    return result.rows[0];
}

// Lists users with how much they have done on the site. Pass a role to
// list only the users who have that role.
export async function getAllUsers(role = null) {
    const result = await pool.query(`
        SELECT users.id, users.first_name, users.last_name, users.email, users.role, users.created_at,
            (SELECT COUNT(*)::int FROM reviews WHERE reviews.user_id = users.id) AS review_count,
            (SELECT COUNT(*)::int FROM service_requests WHERE service_requests.user_id = users.id) AS request_count
        FROM users
        WHERE ($1::text IS NULL OR users.role = $1)
        ORDER BY users.created_at ASC, users.id ASC
    `, [role]);

    return result.rows;
}

export async function updateUserRole(id, role) {
    const result = await pool.query(`
        UPDATE users SET role = $1
        WHERE id = $2
        RETURNING id, first_name, last_name, email, role
    `, [role, id]);

    return result.rows[0];
}
