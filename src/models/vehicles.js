import pool from './db.js';
import { withTransaction } from './transaction.js';

export async function getVehicles(category) {
    let query = `
    SELECT vehicles.*,
        categories.name AS category_name,
        vehicle_images.image_url
    FROM vehicles
    LEFT JOIN categories ON vehicles.category_id = categories.id
    LEFT JOIN vehicle_images
        ON vehicles.id = vehicle_images.vehicle_id
        AND vehicle_images.is_primary = true
    `;
    const params = [];

    if (category) {
        query += ' WHERE categories.name = $1 ';
        params.push(category);
    }

    query += 'ORDER BY vehicles.created_at DESC';
    const result = await pool.query(query, params);
    return result.rows;
}

export async function getAllCategories() {
    const result = await pool.query('SELECT * FROM categories ORDER BY name');
    return result.rows;
}

export async function getVehicleById(id) {
    const result = await pool.query(`
        SELECT vehicles.*, categories.name AS category_name
        FROM vehicles
        LEFT JOIN categories ON vehicles.category_id = categories.id
        WHERE vehicles.id = $1
    `, [id]);
    return result.rows[0];
}

export async function getImagesByVehicleId(id) {
    const result = await pool.query(`
        SELECT * FROM vehicle_images
        WHERE vehicle_id = $1
        ORDER BY is_primary DESC, id ASC
    `, [id]);

    return result.rows;
}

export async function createVehicle({ categoryId, make, model, year, price, mileage, description, isAvailable, imageUrl }) {
    return withTransaction(async (client) => {
        const result = await client.query(`
            INSERT INTO vehicles (category_id, make, model, year, price, mileage, description, is_available)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `, [categoryId, make, model, year, price, mileage, description, isAvailable]);

        const vehicle = result.rows[0];

        if (imageUrl) {
            await client.query(`
                INSERT INTO vehicle_images (vehicle_id, image_url, is_primary)
                VALUES ($1, $2, TRUE)
            `, [vehicle.id, imageUrl]);
        }

        return vehicle;
    });
}

export async function updateVehicle(id, { make, model, year, price, mileage, description, categoryId, isAvailable }) {
    const result = await pool.query(`
        UPDATE vehicles
        SET make = $1, model = $2, year = $3, price = $4, mileage = $5,
            description = $6, category_id = $7, is_available = $8
        WHERE id = $9
        RETURNING *
    `, [make, model, year, price, mileage, description, categoryId || null, isAvailable, id]);

    return result.rows[0];
}

// Reviews and images are removed with the vehicle; service requests keep
// their record but lose the link to the vehicle.
export async function deleteVehicle(id) {
    const result = await pool.query('DELETE FROM vehicles WHERE id = $1', [id]);
    return result.rowCount > 0;
}

// The first image added to a vehicle becomes its primary image.
export async function addVehicleImage(vehicleId, imageUrl) {
    return withTransaction(async (client) => {
        const existing = await client.query(
            'SELECT COUNT(*)::int AS count FROM vehicle_images WHERE vehicle_id = $1',
            [vehicleId]
        );

        const result = await client.query(`
            INSERT INTO vehicle_images (vehicle_id, image_url, is_primary)
            VALUES ($1, $2, $3)
            RETURNING *
        `, [vehicleId, imageUrl, existing.rows[0].count === 0]);

        return result.rows[0];
    });
}

// If the primary image is deleted, the oldest remaining image takes its place.
export async function deleteVehicleImage(vehicleId, imageId) {
    return withTransaction(async (client) => {
        const deleted = await client.query(`
            DELETE FROM vehicle_images
            WHERE id = $1 AND vehicle_id = $2
            RETURNING is_primary
        `, [imageId, vehicleId]);

        if (deleted.rows.length === 0) {
            return false;
        }

        if (deleted.rows[0].is_primary) {
            await client.query(`
                UPDATE vehicle_images SET is_primary = TRUE
                WHERE id = (
                    SELECT id FROM vehicle_images
                    WHERE vehicle_id = $1
                    ORDER BY id ASC
                    LIMIT 1
                )
            `, [vehicleId]);
        }

        return true;
    });
}

export async function setPrimaryVehicleImage(vehicleId, imageId) {
    return withTransaction(async (client) => {
        const image = await client.query(
            'SELECT id FROM vehicle_images WHERE id = $1 AND vehicle_id = $2',
            [imageId, vehicleId]
        );

        if (image.rows.length === 0) {
            return false;
        }

        await client.query('UPDATE vehicle_images SET is_primary = FALSE WHERE vehicle_id = $1', [vehicleId]);
        await client.query('UPDATE vehicle_images SET is_primary = TRUE WHERE id = $1', [imageId]);

        return true;
    });
}

// The newest vehicles that are still for sale, for the home page.
export async function getFeaturedVehicles(limit = 4) {
    const result = await pool.query(`
        SELECT vehicles.*,
            categories.name AS category_name,
            vehicle_images.image_url
        FROM vehicles
        LEFT JOIN categories ON vehicles.category_id = categories.id
        LEFT JOIN vehicle_images
            ON vehicles.id = vehicle_images.vehicle_id
            AND vehicle_images.is_primary = true
        WHERE vehicles.is_available = true
        ORDER BY vehicles.created_at DESC, vehicles.id DESC
        LIMIT $1
    `, [limit]);

    return result.rows;
}
