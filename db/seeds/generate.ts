#!/usr/bin/env -S tsx
/**
 * Generates development seed data.
 *
 * Safe to run repeatedly: existing data is truncated before seeding.
 * Due dates are relative to today, so "due in the next 14 days" style
 * report filters always have matching rows.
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
const TIMEZONE = "America/Indiana/Indianapolis";

type Status = "todo" | "in_progress" | "done";

interface SeedTask {
    title: string;
    category: string | null;
    priority: number;
    estMinutes: number | null;
    /** Days from today (negative = past). The task is due at 11:59 pm local time. null = no due date. */
    dueInDays: number | null;
    status: Status;
}

interface SeedUser {
    name: string;
    email: string;
    categories: { name: string; color: string }[];
    tasks: SeedTask[];
}

const t = (
    title: string,
    category: string | null,
    priority: number,
    estMinutes: number | null,
    dueInDays: number | null,
    status: Status = "todo",
): SeedTask => ({ title, category, priority, estMinutes, dueInDays, status });

// Alice is the demo account: enough tasks that filters visibly narrow the report.
const SEED_USERS: SeedUser[] = [
    {
        name: "Alice Anderson",
        email: "alice@example.com",
        categories: [
            { name: "Chemistry", color: "#2563EB" },
            { name: "Calculus", color: "#7C3AED" },
            { name: "CS 348", color: "#059669" },
            { name: "Work", color: "#D97706" },
            { name: "Personal", color: "#DB2777" },
        ],
        tasks: [
            t("Redo problem set 3", "Chemistry", 5, 90, 2),
            t("Lab report: titration", "Chemistry", 4, 120, 5, "in_progress"),
            t("Read chapter 7", "Chemistry", 2, 45, 9),
            t("Study for midterm 2", "Chemistry", 5, 180, 12),
            t("Office hours question list", "Chemistry", 2, 15, -1, "done"),
            t("WebWork 9", "Calculus", 3, 60, 1),
            t("Review integration by parts", "Calculus", 4, 60, 6),
            t("Practice exam", "Calculus", 5, 120, 13),
            t("Homework 5", "Calculus", 3, 90, -3, "done"),
            t("Record Stage 2 demo", "CS 348", 5, 90, 2, "in_progress"),
            t("Write schema doc", "CS 348", 4, 60, 1, "done"),
            t("Quiz 4 prep", "CS 348", 3, 45, 4),
            t("Read indexing lecture notes", "CS 348", 2, 30, 20),
            t("Submit timesheet", "Work", 4, 10, 1),
            t("Shift swap with Jordan", "Work", 2, 15, 3),
            t("Update resume", "Work", 3, 60, 16),
            t("Laundry", "Personal", 1, 60, 0),
            t("Grocery run", "Personal", 2, 45, 2),
            t("Renew parking permit", "Personal", 4, 15, 8),
            t("Call mom", "Personal", 3, 20, null),
            t("Clean desk", null, 1, 30, null),
        ],
    },
    {
        name: "Bilal Khan",
        email: "bilal@example.com",
        categories: [
            { name: "Physics", color: "#0891B2" },
            { name: "Gym", color: "#65A30D" },
        ],
        tasks: [
            t("Physics problem set 6", "Physics", 4, 120, 3),
            t("Leg day", "Gym", 2, 60, 1),
            t("Read about torque", "Physics", 3, 40, 7, "done"),
        ],
    },
    {
        name: "Chen Wei",
        email: "chen@example.com",
        categories: [
            { name: "History", color: "#B45309" },
            { name: "Club", color: "#4F46E5" },
        ],
        tasks: [
            t("History essay outline", "History", 5, 90, 4),
            t("Plan club meeting", "Club", 3, 30, 2, "in_progress"),
        ],
    },
];

async function main(): Promise<void> {
    console.log("Seeding development data...");

    const passwordHash = await argon2.hash(SEED_PASSWORD);
    const client = await pool.connect();
    let taskCount = 0;

    try {
        // All-or-nothing: a failure partway through leaves the old data intact.
        await client.query("BEGIN");
        await client.query("TRUNCATE TABLE users CASCADE");

        for (const user of SEED_USERS) {
            const userResult = await client.query<{ id: string }>(
                `INSERT INTO users (display_name, email, password_hash)
                 VALUES ($1, $2, $3)
                 RETURNING id`,
                [user.name, user.email, passwordHash],
            );
            const userId = userResult.rows[0]?.id;

            if (!userId) {
                throw new Error(`Insert returned no row for ${user.email}`);
            }

            const categoryIds = new Map<string, string>();

            for (const category of user.categories) {
                const categoryResult = await client.query<{ id: string }>(
                    `INSERT INTO categories (user_id, name, color)
                     VALUES ($1, $2, $3)
                     RETURNING id`,
                    [userId, category.name, category.color],
                );
                const categoryId = categoryResult.rows[0]?.id;

                if (!categoryId) {
                    throw new Error(`Insert returned no row for category ${category.name}`);
                }

                categoryIds.set(category.name, categoryId);
            }

            for (const task of user.tasks) {
                const categoryId = task.category === null ? null : categoryIds.get(task.category);

                if (categoryId === undefined) {
                    throw new Error(
                        `Unknown category "${String(task.category)}" for ${task.title}`,
                    );
                }

                // Due date = today + N days at 11:59 pm in the user's timezone.
                await client.query(
                    `INSERT INTO tasks
                         (user_id, category_id, title, priority, est_minutes, due_at, status, completed_at)
                     VALUES (
                         $1, $2, $3, $4, $5,
                         CASE WHEN $6::int IS NULL THEN NULL
                              ELSE (date_trunc('day', now() AT TIME ZONE $7)
                                    + make_interval(days => $6::int)
                                    + interval '23 hours 59 minutes') AT TIME ZONE $7
                         END,
                         $8::task_status,
                         CASE WHEN $8::task_status = 'done' THEN now() - interval '1 day' END
                     )`,
                    [
                        userId,
                        categoryId,
                        task.title,
                        task.priority,
                        task.estMinutes,
                        task.dueInDays,
                        TIMEZONE,
                        task.status,
                    ],
                );
                taskCount += 1;
            }
        }

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }

    console.log(`Seeded ${String(SEED_USERS.length)} users and ${String(taskCount)} tasks.`);
    console.log(`All seeded accounts use the password: ${SEED_PASSWORD}`);
    console.log(`Demo account: ${SEED_USERS[0]?.email ?? ""}`);
}

main()
    .catch((error: unknown) => {
        console.error("Seeding failed:", error);
        process.exitCode = 1;
    })
    .finally(() => {
        void pool.end();
    });
