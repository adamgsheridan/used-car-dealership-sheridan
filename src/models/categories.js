import pool from './db.js';

export async function getCategoriesWithCounts() {
    const result = await pool.query(`
        SELECT categories.*, COUNT(vehicles.id)::int AS vehicle_count
        FROM categories
        LEFT JOIN vehicles ON vehicles.category_id = categories.id
        GROUP BY categories.id
        ORDER BY categories.name
    `);

    return result.rows;
}

// Names are compared ignoring case, so "suvs" and "SUVs" count as the same.
export async function categoryNameTaken(name, exceptId = null) {
    const result = await pool.query(`
        SELECT 1 FROM categories
        WHERE LOWER(name) = LOWER($1) AND ($2::int IS NULL OR id <> $2)
    `, [name, exceptId]);

    return result.rows.length > 0;
}

export async function createCategory(name) {
    const result = await pool.query(
        'INSERT INTO categories (name) VALUES ($1) RETURNING *',
        [name]
    );

    return result.rows[0];
}

export async function renameCategory(id, name) {
    const result = await pool.query(
        'UPDATE categories SET name = $1 WHERE id = $2 RETURNING *',
        [name, id]
    );

    return result.rows[0];
}

// Vehicles in the category are kept and become uncategorized.
export async function deleteCategory(id) {
    const result = await pool.query('DELETE FROM categories WHERE id = $1', [id]);
    return result.rowCount > 0;
}
