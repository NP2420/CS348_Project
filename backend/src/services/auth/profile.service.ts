import argon2 from "argon2";
import {
    getPasswordIdentityIssues,
    type ChangeEmailBody,
    type ChangePasswordBody,
    type UpdateProfileBody,
    type UpdateThemeBody,
} from "shared";

import { withTransaction } from "../../db/transactions.js";
import { ConflictError, ValidationError } from "../../lib/errors.js";
import {
    sendEmailChangeRequestedNotification,
    sendEmailChangeVerificationEmail,
    sendPasswordChangedNotification,
} from "../../lib/mailer.js";
import { revokeOtherSessionsForUser } from "../../repositories/sessions.repository.js";
import { findUserSettings, updateUserTheme } from "../../repositories/user-settings.repository.js";
import {
    findUserByEmail,
    findUserById,
    updateUserPassword,
    updateUserProfile,
} from "../../repositories/users.repository.js";
import type { PublicUser } from "../../types/user.js";
import { toPublicUser } from "./auth.service.js";
import { buildTokenUrl, issueEmailVerificationToken } from "./email-verification.service.js";
import { verifyCurrentPassword } from "./verify-password.js";

export async function updateProfile(
    userId: string,
    profile: UpdateProfileBody,
): Promise<PublicUser> {
    const user = await updateUserProfile(userId, profile);
    const settings = await findUserSettings(userId);

    return toPublicUser(user, settings);
}

export async function updateTheme(userId: string, theme: UpdateThemeBody): Promise<PublicUser> {
    const settings = await updateUserTheme(userId, theme);
    const user = await findUserById(userId);

    if (!user) {
        throw new ValidationError("Not authenticated");
    }

    return toPublicUser(user, settings);
}

export async function changePassword(
    userId: string,
    input: ChangePasswordBody,
    currentSessionTokenHash: string,
): Promise<void> {
    const user = await verifyCurrentPassword(userId, input.currentPassword);

    if (input.newPassword === input.currentPassword) {
        throw new ValidationError("New password must be different from your current password.", {
            fieldErrors: {
                newPassword: ["New password must be different from your current password."],
            },
        });
    }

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

export async function requestEmailChange(userId: string, input: ChangeEmailBody): Promise<void> {
    const user = await verifyCurrentPassword(userId, input.currentPassword);

    if (input.newEmail === user.email) {
        throw new ValidationError("That's already your current email address.", {
            fieldErrors: { newEmail: ["That's already your current email address."] },
        });
    }

    const existing = await findUserByEmail(input.newEmail);

    if (existing) {
        throw new ConflictError("That email is already registered to another account.", {
            fieldErrors: { newEmail: ["That email is already registered to another account."] },
        });
    }

    const token = await issueEmailVerificationToken(userId, "email_change", input.newEmail);

    await sendEmailChangeVerificationEmail(input.newEmail, buildTokenUrl("/verify-email", token));
    await sendEmailChangeRequestedNotification(user.email, input.newEmail);
}
