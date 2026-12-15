import pool from './db.js';

// Runs the given function inside a transaction on a single connection.
async function withTransaction(work) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await work(client);
        await client.query('COMMIT');
        return result;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

export async function createServiceRequest({ userId, vehicleId, description }) {
    return withTransaction(async (client) => {
        const result = await client.query(`
            INSERT INTO service_requests (user_id, vehicle_id, description, status)
            VALUES ($1, $2, $3, 'submitted')
            RETURNING *
        `, [userId, vehicleId || null, description]);

        const request = result.rows[0];

        await client.query(`
            INSERT INTO service_request_history (service_request_id, status, changed_by)
            VALUES ($1, 'submitted', $2)
        `, [request.id, userId]);

        return request;
    });
}

export async function getServiceRequestsByUserId(userId) {
    const result = await pool.query(`
        SELECT service_requests.*, vehicles.make, vehicles.model, vehicles.year
        FROM service_requests
        LEFT JOIN vehicles ON service_requests.vehicle_id = vehicles.id
        WHERE service_requests.user_id = $1
        ORDER BY service_requests.requested_at DESC
    `, [userId]);

    return result.rows;
}

export async function getAllServiceRequests() {
    const result = await pool.query(`
        SELECT service_requests.*, users.first_name, users.last_name,
            vehicles.make, vehicles.model, vehicles.year
        FROM service_requests
        JOIN users ON service_requests.user_id = users.id
        LEFT JOIN vehicles ON service_requests.vehicle_id = vehicles.id
        ORDER BY service_requests.requested_at DESC
    `);

    return result.rows;
}

export async function getServiceRequestById(id) {
    const result = await pool.query(`
        SELECT service_requests.*, users.first_name, users.last_name, users.email,
            vehicles.make, vehicles.model, vehicles.year
        FROM service_requests
        JOIN users ON service_requests.user_id = users.id
        LEFT JOIN vehicles ON service_requests.vehicle_id = vehicles.id
        WHERE service_requests.id = $1
    `, [id]);

    return result.rows[0];
}

// Changes the status and records the change in the history, or does nothing
// if the status is already the requested one. Returns undefined if the request
// does not exist.
export async function updateServiceRequestStatus(id, status, changedBy) {
    return withTransaction(async (client) => {
        const current = await client.query(`
            SELECT * FROM service_requests WHERE id = $1 FOR UPDATE
        `, [id]);

        if (current.rows.length === 0) {
            return undefined;
        }

        if (current.rows[0].status === status) {
            return current.rows[0];
        }

        const result = await client.query(`
            UPDATE service_requests
            SET status = $1, updated_at = NOW()
            WHERE id = $2
            RETURNING *
        `, [status, id]);

        await client.query(`
            INSERT INTO service_request_history (service_request_id, status, changed_by)
            VALUES ($1, $2, $3)
        `, [id, status, changedBy]);

        return result.rows[0];
    });
}

export async function getHistoryByRequestIds(requestIds) {
    if (requestIds.length === 0) {
        return [];
    }

    const result = await pool.query(`
        SELECT service_request_history.*, users.first_name, users.last_name
        FROM service_request_history
        LEFT JOIN users ON service_request_history.changed_by = users.id
        WHERE service_request_history.service_request_id = ANY($1::int[])
        ORDER BY service_request_history.changed_at ASC, service_request_history.id ASC
    `, [requestIds]);

    return result.rows;
}

export async function getNotesByRequestId(requestId) {
    const result = await pool.query(`
        SELECT service_request_notes.*, users.first_name, users.last_name
        FROM service_request_notes
        LEFT JOIN users ON service_request_notes.author_id = users.id
        WHERE service_request_notes.service_request_id = $1
        ORDER BY service_request_notes.created_at DESC, service_request_notes.id DESC
    `, [requestId]);

    return result.rows;
}

export async function addServiceRequestNote({ requestId, authorId, note }) {
    const result = await pool.query(`
        INSERT INTO service_request_notes (service_request_id, author_id, note)
        VALUES ($1, $2, $3)
        RETURNING *
    `, [requestId, authorId, note]);

    return result.rows[0];
}
