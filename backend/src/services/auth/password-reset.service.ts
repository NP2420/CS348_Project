import argon2 from "argon2";
import { getPasswordIdentityIssues } from "shared";

import { withTransaction } from "../../db/transactions.js";
import { ValidationError } from "../../lib/errors.js";
import { sendPasswordChangedNotification, sendPasswordResetEmail } from "../../lib/mailer.js";
import { hashToken } from "../../lib/tokens.js";
import {
    consumeEmailVerificationToken,
    findValidEmailVerificationToken,
} from "../../repositories/email-verification-tokens.repository.js";
import { revokeSessionsForUser } from "../../repositories/sessions.repository.js";
import {
    findUserByEmail,
    findUserById,
    markEmailVerified,
    updateUserPassword,
} from "../../repositories/users.repository.js";
import { buildTokenUrl, issueEmailVerificationToken } from "./email-verification.service.js";

// Always resolves the same way whether or not the account exists, so the
// response can't be used to probe for accounts.
export async function forgotPassword(email: string): Promise<void> {
    const user = await findUserByEmail(email);

    if (!user) {
        return;
    }

    const token = await issueEmailVerificationToken(user.userId, "password_reset", null);

    await sendPasswordResetEmail(user.email, buildTokenUrl("/reset-password", token));
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHash = hashToken(token);

    const user = await withTransaction(async (client) => {
        const record = await findValidEmailVerificationToken(tokenHash, client);

        if (!record) {
            throw new ValidationError("This password reset link is invalid or has expired.");
        }

        if (record.purpose !== "password_reset") {
            throw new ValidationError("This password reset link is invalid or has expired.");
        }

        const foundUser = await findUserById(record.userId, client);

        if (!foundUser) {
            throw new ValidationError("This password reset link is invalid or has expired.");
        }

        if (foundUser.passwordHash && (await argon2.verify(foundUser.passwordHash, newPassword))) {
            throw new ValidationError(
                "New password must be different from your current password.",
                {
                    fieldErrors: {
                        newPassword: ["New password must be different from your current password."],
                    },
                },
            );
        }

        const identityIssues = getPasswordIdentityIssues(newPassword, foundUser);

        if (identityIssues.length > 0) {
            throw new ValidationError("Invalid password", {
                fieldErrors: { newPassword: identityIssues.map((issue) => issue.message) },
            });
        }

        const newPasswordHash = await argon2.hash(newPassword);

        await updateUserPassword(record.userId, newPasswordHash, client);

        // Using the reset link is at least as strong proof of inbox ownership
        // as clicking a signup link, and resolves the dead-end of a
        // never-verified account whose owner also forgot their password.
        await markEmailVerified(record.userId, client);

        // No "current session" to preserve here
        await revokeSessionsForUser(record.userId, client);

        await consumeEmailVerificationToken(record.tokenHash, client);

        return foundUser;
    });

    await sendPasswordChangedNotification(user.email);
}
