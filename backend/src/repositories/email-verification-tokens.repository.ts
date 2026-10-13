import { pool } from "../db/pool.js";
import type { Executor } from "../db/executor.js";
import { ConflictError, InternalError } from "../lib/errors.js";
import { isUniqueViolation } from "../lib/pg-errors.js";
import type {
    EmailVerificationPurpose,
    EmailVerificationTokenRecord,
} from "../types/email-verification-token.js";

const TOKEN_COLUMNS = `
    token_hash  AS "tokenHash",
    user_id     AS "userId",
    purpose,
    new_email   AS "newEmail",
    expires_at  AS "expiresAt",
    created_at  AS "createdAt",
    consumed_at AS "consumedAt"
`;

export async function createEmailVerificationToken(
    tokenHash: string,
    userId: string,
    purpose: EmailVerificationPurpose,
    newEmail: string | null,
    expiresAt: Date,
    db: Executor = pool,
): Promise<EmailVerificationTokenRecord> {
    try {
        const result = await db.query<EmailVerificationTokenRecord>(
            `
            INSERT INTO email_verification_tokens (token_hash, user_id, purpose, new_email, expires_at)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING ${TOKEN_COLUMNS}
            `,
            [tokenHash, userId, purpose, newEmail, expiresAt],
        );

        const token = result.rows[0];

        if (!token) {
            throw new InternalError("Insert returned no row");
        }

        return token;
    } catch (error) {
        // Two near-simultaneous requests (e.g. a double-click on "resend")
        if (isUniqueViolation(error, "email_verification_tokens_active_unique_idx")) {
            throw new ConflictError(
                "A request is already in progress. Please try again in a moment.",
            );
        }

        throw error;
    }
}

// Token where unconsumed, non-expired. Locks the row (FOR UPDATE)
// Call this inside the same transaction that goes on to consume the token.
export async function findValidEmailVerificationToken(
    tokenHash: string,
    db: Executor = pool,
): Promise<EmailVerificationTokenRecord | null> {
    const result = await db.query<EmailVerificationTokenRecord>(
        `
        SELECT ${TOKEN_COLUMNS}
        FROM email_verification_tokens
        WHERE token_hash = $1
          AND expires_at > now()
          AND consumed_at IS NULL
        FOR UPDATE
        `,
        [tokenHash],
    );

    return result.rows[0] ?? null;
}

export async function consumeEmailVerificationToken(
    tokenHash: string,
    db: Executor = pool,
): Promise<void> {
    await db.query(
        `
        UPDATE email_verification_tokens
        SET consumed_at = now()
        WHERE token_hash = $1
          AND consumed_at IS NULL
        `,
        [tokenHash],
    );
}

// Invalidates any still-active token of this purpose, so a resend can't collide
// with the active-token-per-purpose unique index.
export async function invalidatePendingTokensForUser(
    userId: string,
    purpose: EmailVerificationPurpose,
    db: Executor = pool,
): Promise<void> {
    await db.query(
        `
        UPDATE email_verification_tokens
        SET consumed_at = now()
        WHERE user_id = $1
          AND purpose = $2
          AND consumed_at IS NULL
        `,
        [userId, purpose],
    );
}
