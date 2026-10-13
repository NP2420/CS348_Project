import { randomBytes } from "node:crypto";

import { config } from "../../config/index.js";
import { withTransaction } from "../../db/transactions.js";
import { ValidationError } from "../../lib/errors.js";
import { sendSignupVerificationEmail } from "../../lib/mailer.js";
import { hashToken } from "../../lib/tokens.js";
import {
    consumeEmailVerificationToken,
    createEmailVerificationToken,
    findValidEmailVerificationToken,
    invalidatePendingTokensForUser,
} from "../../repositories/email-verification-tokens.repository.js";
import {
    findUserByEmail,
    markEmailVerified,
    updateUserEmail,
} from "../../repositories/users.repository.js";
import type { EmailVerificationPurpose } from "../../types/email-verification-token.js";

export function buildTokenUrl(path: string, token: string): string {
    return `${config.frontendUrl}${path}?token=${token}`;
}

// Invalidates any still-active token of this purpose, then issues a fresh one.
export async function issueEmailVerificationToken(
    userId: string,
    purpose: EmailVerificationPurpose,
    newEmail: string | null,
): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + config.emailVerification.ttlMs);

    await withTransaction(async (client) => {
        await invalidatePendingTokensForUser(userId, purpose, client);
        await createEmailVerificationToken(
            hashToken(token),
            userId,
            purpose,
            newEmail,
            expiresAt,
            client,
        );
    });

    return token;
}

export async function verifyEmail(token: string): Promise<void> {
    const tokenHash = hashToken(token);

    await withTransaction(async (client) => {
        const record = await findValidEmailVerificationToken(tokenHash, client);

        if (!record) {
            throw new ValidationError("This verification link is invalid or has expired.");
        }

        if (record.purpose === "email_change" && record.newEmail) {
            await updateUserEmail(record.userId, record.newEmail, client);
        }

        await markEmailVerified(record.userId, client);
        await consumeEmailVerificationToken(record.tokenHash, client);
    });
}

// Always resolves the same way whether or not the account exists or is
// already verified, so the response can't be used to probe for accounts.
export async function resendVerification(email: string): Promise<void> {
    const user = await findUserByEmail(email);

    if (user?.emailVerifiedAt !== null) {
        return;
    }

    const token = await issueEmailVerificationToken(user.userId, "signup", null);

    await sendSignupVerificationEmail(user.email, buildTokenUrl("/verify-email", token));
}
