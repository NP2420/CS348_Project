import type { UpdateProfileBody } from "shared";

import { pool } from "../db/pool.js";
import type { Executor } from "../db/executor.js";
import { ConflictError, InternalError } from "../lib/errors.js";
import { isUniqueViolation } from "../lib/pg-errors.js";
import type { UserRecord } from "../types/user.js";

const USER_COLUMNS = `
    id                AS "userId",
    display_name      AS "name",
    email,
    password_hash     AS "passwordHash",
    timezone,
    created_at        AS "createdAt",
    updated_at        AS "updatedAt",
    email_verified_at AS "emailVerifiedAt"
`;

export async function createUser(
    name: string,
    email: string,
    passwordHash: string,
    timezone: string,
    db: Executor = pool,
): Promise<UserRecord> {
    try {
        const result = await db.query<UserRecord>(
            `
            INSERT INTO users (display_name, email, password_hash, timezone)
            VALUES ($1, $2, $3, $4)
            RETURNING ${USER_COLUMNS}
            `,
            [name, email, passwordHash, timezone],
        );

        const user = result.rows[0];

        if (!user) {
            throw new InternalError("Insert returned no row");
        }

        return user;
    } catch (error) {
        if (isUniqueViolation(error, "users_email_key")) {
            throw new ConflictError("Email is already registered");
        }

        throw error;
    }
}

export async function findUserByEmail(
    email: string,
    db: Executor = pool,
): Promise<UserRecord | null> {
    const result = await db.query<UserRecord>(
        `
        SELECT ${USER_COLUMNS}
        FROM users
        WHERE email = $1
        `,
        [email],
    );

    return result.rows[0] ?? null;
}

export async function findUserById(
    userId: string,
    db: Executor = pool,
): Promise<UserRecord | null> {
    const result = await db.query<UserRecord>(
        `
        SELECT ${USER_COLUMNS}
        FROM users
        WHERE id = $1
        `,
        [userId],
    );

    return result.rows[0] ?? null;
}

export async function updateUserProfile(
    userId: string,
    profile: UpdateProfileBody,
    db: Executor = pool,
): Promise<UserRecord> {
    const result = await db.query<UserRecord>(
        `
        UPDATE users
        SET display_name = $2, timezone = $3
        WHERE id = $1
        RETURNING ${USER_COLUMNS}
        `,
        [userId, profile.name, profile.timezone],
    );

    const user = result.rows[0];

    if (!user) {
        throw new InternalError("Update returned no row");
    }

    return user;
}

export async function updateUserPassword(
    userId: string,
    passwordHash: string,
    db: Executor = pool,
): Promise<void> {
    await db.query(
        `
        UPDATE users
        SET password_hash = $2
        WHERE id = $1
        `,
        [userId, passwordHash],
    );
}

export async function updateUserEmail(
    userId: string,
    email: string,
    db: Executor = pool,
): Promise<void> {
    try {
        await db.query(
            `
            UPDATE users
            SET email = $2
            WHERE id = $1
            `,
            [userId, email],
        );
    } catch (error) {
        if (isUniqueViolation(error, "users_email_key")) {
            throw new ConflictError("Email is already registered");
        }

        throw error;
    }
}

export async function markEmailVerified(userId: string, db: Executor = pool): Promise<void> {
    await db.query(
        `
        UPDATE users
        SET email_verified_at = now()
        WHERE id = $1
        `,
        [userId],
    );
}

export async function deleteUser(userId: string, db: Executor = pool): Promise<void> {
    await db.query(
        `
        DELETE FROM users
        WHERE id = $1
        `,
        [userId],
    );
}
