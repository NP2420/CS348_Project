import argon2 from "argon2";
import request from "supertest";

import { pool } from "../../src/db/pool.js";
import { app } from "./app.js";

let counter = 0;

export function uniqueEmail(prefix = "user"): string {
    counter += 1;
    return `${prefix}-${String(Date.now())}-${String(counter)}@example.com`;
}

export type LoggedInUser = {
    userId: string;
    email: string;
    /** The session cookie ("sid=..."), ready for `.set("Cookie", cookie)`. */
    cookie: string;
};

const PASSWORD = "Sup3rSecurePass!23";
// Hashing is deliberately slow, so hash the shared test password only once.
let passwordHash: Promise<string> | undefined;

// Insert a verified user directly (sign-up is rate limited, and has its own path),
// then log in through the API and return the session cookie.
export async function createLoggedInUser(name = "Test User"): Promise<LoggedInUser> {
    const email = uniqueEmail();
    passwordHash ??= argon2.hash(PASSWORD);

    const inserted = await pool.query<{ id: string }>(
        `INSERT INTO users (display_name, email, password_hash, email_verified_at)
         VALUES ($1, $2, $3, now())
         RETURNING id`,
        [name, email, await passwordHash],
    );
    const userId = inserted.rows[0]?.id;

    if (userId === undefined) {
        throw new Error("User insert returned no row");
    }

    const login = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
    const cookies = login.headers["set-cookie"] as unknown as string[] | undefined;
    const cookie = cookies?.find((c) => c.startsWith("sid="))?.split(";")[0];

    if (login.status !== 200 || cookie === undefined) {
        throw new Error(`Login failed: ${String(login.status)}`);
    }

    return { userId, email, cookie };
}

// Categories have no API for creating them, so tests insert them directly.
export async function createCategory(userId: string, name: string): Promise<string> {
    const result = await pool.query<{ id: string }>(
        "INSERT INTO categories (user_id, name) VALUES ($1, $2) RETURNING id",
        [userId, name],
    );
    const id = result.rows[0]?.id;

    if (id === undefined) {
        throw new Error("Category insert returned no row");
    }

    return id;
}
