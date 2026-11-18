import { pool } from "../../db/pool.js";
import type { Executor } from "../../db/executor.js";

export type AuthTokenPurpose = "verify_email" | "reset_password";

// Unused tokens for the same purpose are dropped, so only the newest email's link works.
export async function replaceAuthToken(
    userId: string,
    purpose: AuthTokenPurpose,
    tokenHash: string,
    expiresAt: Date,
    db: Executor = pool,
): Promise<void> {
    await db.query(
        `
        WITH removed AS (
            DELETE FROM auth_tokens
            WHERE user_id = $1
              AND purpose = $2
              AND used_at IS NULL
        )
        INSERT INTO auth_tokens (token_hash, user_id, purpose, expires_at)
        VALUES ($3, $1, $2, $4)
        `,
        [userId, purpose, tokenHash, expiresAt],
    );
}

// Unlike consumeAuthToken, leaves the token usable.
export async function findActiveAuthToken(
    tokenHash: string,
    purpose: AuthTokenPurpose,
    db: Executor = pool,
): Promise<string | null> {
    const result = await db.query<{ userId: string }>(
        `
        SELECT user_id AS "userId"
        FROM auth_tokens
        WHERE token_hash = $1
          AND purpose = $2
          AND used_at IS NULL
          AND expires_at > now()
        `,
        [tokenHash, purpose],
    );

    return result.rows[0]?.userId ?? null;
}

// One UPDATE, so two requests racing with the same link can't both succeed.
export async function consumeAuthToken(
    tokenHash: string,
    purpose: AuthTokenPurpose,
    db: Executor = pool,
): Promise<string | null> {
    const result = await db.query<{ userId: string }>(
        `
        UPDATE auth_tokens
        SET used_at = now()
        WHERE token_hash = $1
          AND purpose = $2
          AND used_at IS NULL
          AND expires_at > now()
        RETURNING user_id AS "userId"
        `,
        [tokenHash, purpose],
    );

    return result.rows[0]?.userId ?? null;
}

export async function deleteExpiredAuthTokens(db: Executor = pool): Promise<number> {
    const result = await db.query(
        `
        DELETE FROM auth_tokens
        WHERE expires_at < now()
        `,
    );

    return result.rowCount ?? 0;
}
