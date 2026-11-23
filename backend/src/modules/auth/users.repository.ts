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

// Only the sign-in and email flows need the hash and verification state; other queries leave
// them out.
const USER_COLUMNS = `
    ${PUBLIC_USER_COLUMNS},
    password_hash     AS "passwordHash",
    email_verified_at AS "emailVerifiedAt"
`;

export async function createUser(
    name: string,
    email: string,
    termsVersion: string,
    db: Executor = pool,
): Promise<PublicUser> {
    try {
        const result = await db.query<PublicUser>(
            `
            INSERT INTO users (display_name, email, terms_version, terms_accepted_at)
            VALUES ($1, $2, $3, now())
            RETURNING ${PUBLIC_USER_COLUMNS}
            `,
            [name, email, termsVersion],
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

export async function updateDisplayName(
    userId: string,
    name: string,
    db: Executor = pool,
): Promise<PublicUser | null> {
    const result = await db.query<PublicUser>(
        `
        UPDATE users
        SET display_name = $2
        WHERE id = $1
        RETURNING ${PUBLIC_USER_COLUMNS}
        `,
        [userId, name],
    );

    return result.rows[0] ?? null;
}

// Signing up again before finishing keeps the account but takes the newer name and records the
// new acceptance of the Terms.
export async function updateUnfinishedSignup(
    userId: string,
    name: string,
    termsVersion: string,
    db: Executor = pool,
): Promise<boolean> {
    const result = await db.query(
        `
        UPDATE users
        SET display_name = $2,
            terms_version = $3,
            terms_accepted_at = now()
        WHERE id = $1
          AND email_verified_at IS NULL
        `,
        [userId, name, termsVersion],
    );

    return result.rowCount === 1;
}

// Choosing the password from the emailed link also proves the address.
export async function finishAccount(
    userId: string,
    passwordHash: string,
    db: Executor = pool,
): Promise<boolean> {
    const result = await db.query(
        `
        UPDATE users
        SET password_hash = $2,
            email_verified_at = now()
        WHERE id = $1
          AND email_verified_at IS NULL
        `,
        [userId, passwordHash],
    );

    return result.rowCount === 1;
}

// Only finished accounts have a password to replace.
export async function replacePassword(
    userId: string,
    passwordHash: string,
    db: Executor = pool,
): Promise<boolean> {
    const result = await db.query(
        `
        UPDATE users
        SET password_hash = $2
        WHERE id = $1
          AND email_verified_at IS NOT NULL
        `,
        [userId, passwordHash],
    );

    return result.rowCount === 1;
}

// Sign-ups never finished within a week, unless their latest link is still valid. Frees the
// address and keeps abandoned rows from piling up.
export async function deleteAbandonedSignups(db: Executor = pool): Promise<number> {
    const result = await db.query(
        `
        DELETE FROM users u
        WHERE u.email_verified_at IS NULL
          AND u.created_at < now() - INTERVAL '7 days'
          AND NOT EXISTS (
              SELECT 1
              FROM auth_tokens t
              WHERE t.user_id = u.id
                AND t.used_at IS NULL
                AND t.expires_at > now()
          )
        `,
    );

    return result.rowCount ?? 0;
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
