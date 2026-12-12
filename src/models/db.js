import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DB_URL,
    ssl: {
        rejectUnauthorized: false,
    }
});

pool.on('error', (err) => {
    console.error('Unexpected database error:', err.message);
});

export default pool;