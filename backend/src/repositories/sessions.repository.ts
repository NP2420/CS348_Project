import { pool } from "../db/pool.js";
import type { Executor } from "../db/executor.js";
import { InternalError } from "../lib/errors.js";
import type { SessionRecord } from "../types/session.js";

const SESSION_COLUMNS = `
    token_hash AS "tokenHash",
    user_id    AS "userId",
    expires_at AS "expiresAt",
    created_at AS "createdAt",
    revoked_at AS "revokedAt"
`;

export async function createSession(
    tokenHash: string,
    userId: string,
    expiresAt: Date,
    db: Executor = pool,
): Promise<SessionRecord> {
    const result = await db.query<SessionRecord>(
        `
        INSERT INTO sessions (token_hash, user_id, expires_at)
        VALUES ($1, $2, $3)
        RETURNING ${SESSION_COLUMNS}
        `,
        [tokenHash, userId, expiresAt],
    );

    const session = result.rows[0];

    if (!session) {
        throw new InternalError("Insert returned no row");
    }

    return session;
}

// Session where non-expired, non-revoked
export async function findValidSession(
    tokenHash: string,
    db: Executor = pool,
): Promise<SessionRecord | null> {
    const result = await db.query<SessionRecord>(
        `
        SELECT ${SESSION_COLUMNS}
        FROM sessions
        WHERE token_hash = $1
          AND expires_at > now()
          AND revoked_at IS NULL
        `,
        [tokenHash],
    );

    return result.rows[0] ?? null;
}

export async function revokeSession(tokenHash: string, db: Executor = pool): Promise<void> {
    await db.query(
        `
        UPDATE sessions
        SET revoked_at = now()
        WHERE token_hash = $1
          AND revoked_at IS NULL
        `,
        [tokenHash],
    );
}

export async function revokeSessionsForUser(userId: string, db: Executor = pool): Promise<void> {
    await db.query(
        `
        UPDATE sessions
        SET revoked_at = now()
        WHERE user_id = $1
          AND revoked_at IS NULL
        `,
        [userId],
    );
}

// Revokes every other session for this user, keeping the current one (e.g. after a password change).
export async function revokeOtherSessionsForUser(
    userId: string,
    exceptTokenHash: string,
    db: Executor = pool,
): Promise<void> {
    await db.query(
        `
        UPDATE sessions
        SET revoked_at = now()
        WHERE user_id = $1
          AND token_hash <> $2
          AND revoked_at IS NULL
        `,
        [userId, exceptTokenHash],
    );
}

// Deletes sessions expired for at least 30 days
export async function deleteExpiredSessions(db: Executor = pool): Promise<number> {
    const result = await db.query(
        `
        DELETE FROM sessions
        WHERE expires_at < now() - INTERVAL '30 days'
        `,
    );

    return result.rowCount ?? 0;
}
