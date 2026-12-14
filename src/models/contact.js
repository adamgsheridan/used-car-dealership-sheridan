import pool from './db.js';

export async function createContactMessage({ name, email, message }) {
    const result = await pool.query(`
        INSERT INTO contact_messages (name, email, message)
        VALUES ($1, $2, $3)
        RETURNING *
    `, [name, email, message]);

    return result.rows[0];
}

export async function getAllContactMessages() {
    const result = await pool.query(`
        SELECT * FROM contact_messages
        ORDER BY is_read ASC, created_at DESC
    `);

    return result.rows;
}

export async function setContactMessageRead(id, isRead) {
    const result = await pool.query(`
        UPDATE contact_messages
        SET is_read = $1
        WHERE id = $2
        RETURNING *
    `, [isRead, id]);

    return result.rows[0];
}
