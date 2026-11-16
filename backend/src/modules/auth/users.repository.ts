import { pool } from "../../db/pool.js";
import type { Executor } from "../../db/executor.js";
import { ConflictError, InternalError } from "../../lib/errors.js";
import { isUniqueViolation } from "../../lib/postgres-errors.js";
import type { PublicUser, UserRecord } from "./user.types.js";

const PUBLIC_USER_COLUMNS = `
    id           AS "userId",
    display_name AS "name",
    email,
    created_at   AS "createdAt"
`;

// Only login needs the password hash, so every other query leaves it out.
const USER_COLUMNS = `${PUBLIC_USER_COLUMNS}, password_hash AS "passwordHash"`;

export async function createUser(
    name: string,
    email: string,
    passwordHash: string,
    db: Executor = pool,
): Promise<PublicUser> {
    try {
        const result = await db.query<PublicUser>(
            `
            INSERT INTO users (display_name, email, password_hash)
            VALUES ($1, $2, $3)
            RETURNING ${PUBLIC_USER_COLUMNS}
            `,
            [name, email, passwordHash],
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
): Promise<PublicUser | null> {
    const result = await db.query<PublicUser>(
        `
        SELECT ${PUBLIC_USER_COLUMNS}
        FROM users
        WHERE id = $1
        `,
        [userId],
    );

    return result.rows[0] ?? null;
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
