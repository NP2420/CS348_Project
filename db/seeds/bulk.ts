#!/usr/bin/env -S tsx
/**
 * Adds many extra users, tasks and sessions so EXPLAIN shows how the indexes behave on a realistic table.
 * With only the regular seed (a few dozen tasks), PostgreSQL scans the whole table because that
 * is cheaper than using an index.
 *
 * Run after `npm run db:seed`. Running it again replaces the earlier bulk data;
 * `npm run db:reset` removes it.
 */

import argon2 from "argon2";
import pg from "pg";

const { Pool } = pg;

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
    console.error("Missing required environment variable: DATABASE_URL");
    process.exit(1);
}

if (process.env.NODE_ENV === "production") {
    console.error("Refusing to seed a production database.");
    process.exit(1);
}

const USERS = Number(process.env.BULK_USERS ?? 2000);
const TASKS_PER_USER = Number(process.env.BULK_TASKS_PER_USER ?? 100);
const EMAIL_PATTERN = "bulk-%@example.com";

const pool = new Pool({ connectionString: DATABASE_URL });

async function main(): Promise<void> {
    // Bulk users can sign in with the regular seed password.
    const passwordHash = await argon2.hash("seed-password-123");
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Cascades to their sessions, categories and tasks.
        await client.query("DELETE FROM users WHERE email LIKE $1", [EMAIL_PATTERN]);

        await client.query(
            `
            INSERT INTO users (email, display_name, password_hash, email_verified_at)
            SELECT 'bulk-' || g || '@example.com', 'Bulk user ' || g, $1, now()
            FROM generate_series(1, $2::int) AS g
            `,
            [passwordHash, USERS],
        );

        await client.query(
            `
            INSERT INTO categories (user_id, name, color)
            SELECT u.id, c.name, c.color
            FROM users u
            CROSS JOIN (VALUES
                ('Work', '#2563eb'), ('School', '#16a34a'), ('Home', '#d97706'),
                ('Health', '#dc2626'), ('Errands', '#7c3aed')
            ) AS c (name, color)
            WHERE u.email LIKE $1
            `,
            [EMAIL_PATTERN],
        );

        // About 10% have no category and 10% no due date; due dates spread over +/- 90 days.
        await client.query(
            `
            WITH owners AS (
                SELECT u.id, array_agg(c.id) AS category_ids
                FROM users u
                JOIN categories c ON c.user_id = u.id
                WHERE u.email LIKE $1
                GROUP BY u.id
            ),
            rows AS (
                SELECT
                    o.id AS user_id,
                    o.category_ids,
                    g,
                    random() AS r_status,
                    random() AS r_category,
                    random() AS r_due
                FROM owners o
                CROSS JOIN generate_series(1, $2::int) AS g
            )
            INSERT INTO tasks
                (user_id, category_id, title, priority, est_minutes, due_at, status, completed_at)
            SELECT
                user_id,
                CASE WHEN r_category < 0.1 THEN NULL
                     ELSE category_ids[1 + floor(r_category * cardinality(category_ids))::int]
                END,
                'Bulk task ' || g,
                1 + floor(random() * 5)::int,
                CASE WHEN random() < 0.2 THEN NULL ELSE 15 * (1 + floor(random() * 16)::int) END,
                CASE WHEN r_due < 0.1 THEN NULL
                     ELSE date_trunc('hour', now()) + make_interval(days => floor(r_due * 181)::int - 90)
                END,
                CASE WHEN r_status < 0.3 THEN 'done'
                     WHEN r_status < 0.45 THEN 'in_progress'
                     ELSE 'todo'
                END::task_status,
                CASE WHEN r_status < 0.3 THEN now() END
            FROM rows
            `,
            [EMAIL_PATTERN, TASKS_PER_USER],
        );

        // Three sessions per user: current, expired, and expired long ago (some revoked), so the
        // session lookup, "sign out everywhere" and the cleanup job each have rows to search.
        await client.query(
            `
            INSERT INTO sessions (token_hash, user_id, expires_at, created_at, revoked_at)
            SELECT
                encode(sha256(convert_to(u.id::text || ':' || s, 'UTF8')), 'hex'),
                u.id,
                now() + make_interval(days => 7 - 20 * s),
                now() - make_interval(days => 20 * s + 1),
                CASE WHEN s > 0 AND random() < 0.5 THEN now() - make_interval(days => 20 * s) END
            FROM users u
            CROSS JOIN generate_series(0, 2) AS s
            WHERE u.email LIKE $1
            `,
            [EMAIL_PATTERN],
        );

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }

    // Fresh statistics, so the planner knows how large the table now is.
    await pool.query("ANALYZE users, categories, tasks, sessions");

    const { rows } = await pool.query<{ tasks: number }>(
        "SELECT count(*)::int AS tasks FROM tasks",
    );
    const total = String(rows[0]?.tasks ?? 0);
    console.log(
        `Added ${String(USERS)} bulk users with ${String(TASKS_PER_USER)} tasks each (${total} tasks in total).`,
    );
}

main()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
