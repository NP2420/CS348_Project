#!/usr/bin/env -S tsx
/**
 * Generates development seed data.
 *
 * Safe to run repeatedly: existing data is truncated before seeding.
 */

import argon2 from "argon2";
import pg from "pg";

import "dotenv/config";

const { Pool } = pg;

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
    console.error("Missing required environment variable: DATABASE_URL");
    process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL });

const SEED_PASSWORD = "seed-password-123";

const SEED_USERS = [
    { name: "Alice Anderson", email: "alice@example.com" },
    { name: "Bilal Khan", email: "bilal@example.com" },
    { name: "Chen Wei", email: "chen@example.com" },
];

async function main(): Promise<void> {
    console.log("Seeding development data...");

    await pool.query("TRUNCATE TABLE sessions, users RESTART IDENTITY CASCADE");

    const passwordHash = await argon2.hash(SEED_PASSWORD);

    for (const user of SEED_USERS) {
        await pool.query(
            `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)`,
            [user.name, user.email, passwordHash]
        );
    }

    console.log(`Seeded ${SEED_USERS.length} users.`);
    console.log(`All seeded accounts use the password: ${SEED_PASSWORD}`);
}

main()
    .catch((error: unknown) => {
        console.error("Seeding failed:", error);
        process.exitCode = 1;
    })
    .finally(() => {
        void pool.end();
    });