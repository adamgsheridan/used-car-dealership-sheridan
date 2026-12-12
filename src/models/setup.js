import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import pool from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Every test account uses this password (see README).
const TEST_PASSWORD = 'P@$$w0rd!';

const TEST_USERS = [
    { firstName: 'Olivia', lastName: 'Owner', email: 'admin@example.com', role: 'admin' },
    { firstName: 'Evan', lastName: 'Employee', email: 'employee@example.com', role: 'employee' },
    { firstName: 'Casey', lastName: 'Customer', email: 'user@example.com', role: 'customer' }
];

async function readSql(fileName) {
    return fs.readFile(path.join(__dirname, 'sql', fileName), 'utf8');
}

async function seedTestUsers() {
    const hash = await bcrypt.hash(TEST_PASSWORD, 10);

    for (const user of TEST_USERS) {
        await pool.query(`
            INSERT INTO users (first_name, last_name, email, password_hash, role)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (email) DO NOTHING
        `, [user.firstName, user.lastName, user.email, hash, user.role]);
    }
}

export async function setupDatabase() {
    await pool.query(await readSql('schema.sql'));

    const { rows } = await pool.query('SELECT EXISTS (SELECT 1 FROM vehicles) AS has_data');
    if (!rows[0].has_data) {
        console.log('Seeding database...');
        await pool.query(await readSql('seed.sql'));
        console.log('Database seeded successfully');
    }

    await seedTestUsers();
}

export async function testConnection() {
    const result = await pool.query('SELECT NOW() AS current_time');
    console.log(`Database connection successful: ${result.rows[0].current_time.toISOString()}`);
}