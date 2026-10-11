import argon2 from "argon2";
import { getPasswordIdentityIssues } from "shared";

import { withTransaction } from "../../db/transactions.js";
import { ValidationError } from "../../lib/errors.js";
import { sendEmailChangeVerificationEmail, sendPasswordChangedNotification } from "../../lib/mailer.js";
import { revokeOtherSessionsForUser } from "../../repositories/sessions.repository.js";
import {
    findUserById,
    updateUserPassword,
    updateUserProfile,
} from "../../repositories/users.repository.js";
import type { PublicUser, UserRecord } from "../../types/user.js";
import { toPublicUser } from "./auth.service.js";
import { buildVerifyUrl, issueEmailVerificationToken } from "./email-verification.service.js";

export async function updateProfile(
    userId: string,
    profile: { name: string; timezone: string },
): Promise<PublicUser> {
    const user = await updateUserProfile(userId, profile);

    return toPublicUser(user);
}

async function verifyCurrentPassword(userId: string, currentPassword: string): Promise<UserRecord> {
    const user = await findUserById(userId);

    if (!user?.passwordHash) {
        throw new ValidationError("Current password is incorrect");
    }

    if (!(await argon2.verify(user.passwordHash, currentPassword))) {
        throw new ValidationError("Current password is incorrect");
    }

    return user;
}

export async function changePassword(
    userId: string,
    input: { currentPassword: string; newPassword: string },
    currentSessionTokenHash: string,
): Promise<void> {
    const user = await verifyCurrentPassword(userId, input.currentPassword);

    const identityIssues = getPasswordIdentityIssues(input.newPassword, user);

    if (identityIssues.length > 0) {
        throw new ValidationError("Invalid password", {
            fieldErrors: { newPassword: identityIssues.map((issue) => issue.message) },
        });
    }

    const newPasswordHash = await argon2.hash(input.newPassword);

    await withTransaction(async (client) => {
        await updateUserPassword(userId, newPasswordHash, client);
        await revokeOtherSessionsForUser(userId, currentSessionTokenHash, client);
    });

    await sendPasswordChangedNotification(user.email);
}

export async function requestEmailChange(
    userId: string,
    input: { newEmail: string; currentPassword: string },
): Promise<void> {
    await verifyCurrentPassword(userId, input.currentPassword);

    const token = await issueEmailVerificationToken(userId, "email_change", input.newEmail);

    await sendEmailChangeVerificationEmail(input.newEmail, buildVerifyUrl(token));
}
