import { randomBytes } from "node:crypto";
import argon2 from "argon2";
import { isValidTimeZone, type DeleteAccountBody, type LoginBody, type RegisterBody } from "shared";

import {
    createSession,
    revokeSession,
    revokeSessionsForUser,
} from "../../repositories/sessions.repository.js";

import {
    createDefaultUserSettings,
    findUserSettings,
} from "../../repositories/user-settings.repository.js";

import {
    createUser,
    deleteUser,
    findUserByEmail,
    findUserById,
} from "../../repositories/users.repository.js";

import { DEFAULT_TIMEZONE, config } from "../../config/index.js";
import { withTransaction } from "../../db/transactions.js";
import { EmailNotVerifiedError, UnauthorizedError, ValidationError } from "../../lib/errors.js";
import { sendSignupVerificationEmail } from "../../lib/mailer.js";
import { hashToken } from "../../lib/tokens.js";
import type { UserSettingsRecord } from "../../types/user-settings.js";
import type { PublicUser, UserRecord } from "../../types/user.js";
import { buildTokenUrl, issueEmailVerificationToken } from "./email-verification.service.js";
import { verifyCurrentPassword } from "./verify-password.js";

// Use a dummy Argon2 hash when the user does not exist to reduce timing differences.
const DUMMY_PASSWORD_HASH = await argon2.hash(randomBytes(32).toString("hex"));

// Type conversion. `settings` is null only for accounts that predate the
// settings table being backfilled; that case falls back to app defaults.
export function toPublicUser(user: UserRecord, settings: UserSettingsRecord | null): PublicUser {
    return {
        userId: user.userId,
        name: user.name,
        email: user.email,
        timezone: user.timezone,
        theme: {
            mode: settings?.themeMode ?? "system",
            primary: settings?.themePrimary ?? null,
            accent: settings?.themeAccent ?? null,
            background: settings?.themeBackground ?? null,
        },
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
}

function normaliseEmail(email: string): string {
    return email.trim().toLowerCase();
}

// Hash password, create the (unverified) user and their default settings,
// and send a verification email.
export async function registerUser(input: RegisterBody): Promise<PublicUser> {
    const passwordHash = await argon2.hash(input.password);
    const timezone =
        input.timezone !== undefined && isValidTimeZone(input.timezone)
            ? input.timezone
            : DEFAULT_TIMEZONE;

    const { user, settings } = await withTransaction(async (client) => {
        const createdUser = await createUser(
            input.name.trim(),
            normaliseEmail(input.email),
            passwordHash,
            timezone,
            client,
        );
        const createdSettings = await createDefaultUserSettings(createdUser.userId, client);

        return { user: createdUser, settings: createdSettings };
    });

    const token = await issueEmailVerificationToken(user.userId, "signup", null);
    await sendSignupVerificationEmail(user.email, buildTokenUrl("/verify-email", token));

    return toPublicUser(user, settings);
}

type LoginResult = {
    user: PublicUser;
    sessionToken: string;
    expiresAt: Date;
};

// Authenticate credentials and establish a session.
export async function loginUser(input: LoginBody): Promise<LoginResult> {
    const user = await findUserByEmail(normaliseEmail(input.email));

    const passwordValid = await argon2.verify(
        user?.passwordHash ?? DUMMY_PASSWORD_HASH,
        input.password,
    );

    if (!user || !passwordValid) {
        throw new UnauthorizedError("Invalid email or password");
    }

    if (user.emailVerifiedAt === null) {
        throw new EmailNotVerifiedError();
    }

    const settings = await findUserSettings(user.userId);

    const sessionToken = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + config.session.ttlMs);

    await createSession(hashToken(sessionToken), user.userId, expiresAt);

    return {
        user: toPublicUser(user, settings),
        sessionToken,
        expiresAt,
    };
}

// End the current session by revoking its stored token hash.
export async function logoutUser(sessionToken: string): Promise<void> {
    await revokeSession(hashToken(sessionToken));
}

// Retrieve the authenticated user's public information.
export async function getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await findUserById(userId);

    if (!user) {
        throw new UnauthorizedError("Not authenticated");
    }

    const settings = await findUserSettings(userId);

    return toPublicUser(user, settings);
}

// Requires the account's current name and password as an explicit-intent
// check before this irreversible action proceeds.
export async function deleteAccount(userId: string, input: DeleteAccountBody): Promise<void> {
    const user = await verifyCurrentPassword(userId, input.currentPassword);

    if (input.name.trim() !== user.name) {
        throw new ValidationError("That doesn't match your name on file.", {
            fieldErrors: { name: ["That doesn't match your name on file."] },
        });
    }

    await withTransaction(async (client) => {
        await revokeSessionsForUser(userId, client);
        await deleteUser(userId, client);
    });
}
