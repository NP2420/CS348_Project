import { createHash, randomBytes } from "node:crypto";
import argon2 from "argon2";
import { passwordPersonalInfoProblems, TERMS_VERSION } from "shared";

import {
    sendAccountExistsEmail,
    sendFinishSignupEmail,
    sendPasswordChangedEmail,
    sendResetPasswordEmail,
} from "./auth.emails.js";
import {
    consumeAuthToken,
    findActiveAuthToken,
    replaceAuthToken,
    type AuthTokenPurpose,
} from "./auth-tokens.repository.js";
import { isPasswordBreached } from "./password-breach.js";
import { createSession, revokeSession, revokeSessionsForUser } from "./sessions.repository.js";
import {
    createUser,
    deleteUser,
    finishAccount,
    findUserByEmail,
    findUserById,
    replacePassword,
    updateUnfinishedSignup,
} from "./users.repository.js";

import { config } from "../../config/index.js";
import type { Executor } from "../../db/executor.js";
import { withTransaction } from "../../db/transactions.js";
import { logger } from "../../lib/logger.js";
import {
    ConflictError,
    InvalidLinkError,
    UnauthorizedError,
    ValidationError,
} from "../../lib/errors.js";
import type { PublicUser, UserRecord } from "./user.types.js";

const SIGNUP_LINK_TTL_MS = 1000 * 60 * 60 * 24;
const RESET_LINK_TTL_MS = 1000 * 60 * 30;

// Use a dummy Argon2 hash when the user does not exist to reduce timing differences.
const DUMMY_PASSWORD_HASH = await argon2.hash(randomBytes(32).toString("hex"));

function toPublicUser(user: UserRecord): PublicUser {
    return {
        userId: user.userId,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
    };
}

// Session and emailed-link tokens are random, so a fast hash is enough; only hashes are stored.
export function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

async function issueLinkToken(
    userId: string,
    purpose: AuthTokenPurpose,
    ttlMs: number,
    db?: Executor,
): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    await replaceAuthToken(userId, purpose, hashToken(token), new Date(Date.now() + ttlMs), db);

    return token;
}

// Same error shape as schema failures, so the client shows them the same way. The breach check
// is skipped when the password already fails, to avoid a needless network call.
async function assertPasswordAllowed(password: string, account: { name: string; email: string }) {
    const problems = passwordPersonalInfoProblems(password, account);

    if (problems.length === 0 && (await isPasswordBreached(password))) {
        problems.push(
            "This password has appeared in a data breach, so it's easy to guess. Choose a different one.",
        );
    }

    if (problems.length > 0) {
        throw new ValidationError("Invalid request", {
            formErrors: [],
            fieldErrors: { password: problems },
        });
    }
}

function normaliseEmail(email: string): string {
    return email.trim().toLowerCase();
}

type RegisterUserInput = {
    name: string;
    email: string;
};

// Always ends the same way for the caller ("check your email"), whether or not the email was
// already registered; the email itself says which case it was. The route has already checked
// that the Terms were accepted; the version recorded is the server's, not the browser's.
export async function registerUser(input: RegisterUserInput): Promise<void> {
    const name = input.name.trim();
    const email = normaliseEmail(input.email);

    try {
        const token = await withTransaction(async (client) => {
            const user = await createUser(name, email, TERMS_VERSION, client);
            return issueLinkToken(user.userId, "verify_email", SIGNUP_LINK_TTL_MS, client);
        });

        await sendFinishSignupEmail(email, name, token);
        return;
    } catch (error) {
        if (!(error instanceof ConflictError)) {
            throw error;
        }
    }

    const existing = await findUserByEmail(email);

    if (!existing) {
        return;
    }

    if (existing.emailVerifiedAt !== null) {
        await sendAccountExistsEmail(existing.email, existing.name);
        return;
    }

    const token = await withTransaction(async (client) => {
        const updated = await updateUnfinishedSignup(existing.userId, name, TERMS_VERSION, client);

        return updated
            ? issueLinkToken(existing.userId, "verify_email", SIGNUP_LINK_TTL_MS, client)
            : null;
    });

    if (token !== null) {
        await sendFinishSignupEmail(email, name, token);
    }
}

export async function resendSignupLink(email: string): Promise<void> {
    const user = await findUserByEmail(normaliseEmail(email));

    if (!user) {
        return;
    }

    if (user.emailVerifiedAt !== null) {
        return;
    }

    const token = await issueLinkToken(user.userId, "verify_email", SIGNUP_LINK_TTL_MS);
    await sendFinishSignupEmail(user.email, user.name, token);
}

type SessionResult = {
    user: PublicUser;
    sessionToken: string;
    expiresAt: Date;
};

async function startSession(user: PublicUser, db?: Executor): Promise<SessionResult> {
    const sessionToken = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + config.session.ttlMs);

    await createSession(hashToken(sessionToken), user.userId, expiresAt, db);

    return { user, sessionToken, expiresAt };
}

type SavePassword = (userId: string, passwordHash: string, db: Executor) => Promise<boolean>;

// The link is checked before the password but only used once the password is accepted, so a
// rejected password doesn't cost the user their link.
async function setPasswordFromLink(
    token: string,
    purpose: AuthTokenPurpose,
    password: string,
    save: SavePassword,
): Promise<SessionResult> {
    const tokenHash = hashToken(token);
    const userId = await findActiveAuthToken(tokenHash, purpose);
    const user = userId === null ? null : await findUserById(userId);

    if (!user) {
        throw new InvalidLinkError();
    }

    await assertPasswordAllowed(password, user);
    const passwordHash = await argon2.hash(password);

    return withTransaction(async (client) => {
        const consumedBy = await consumeAuthToken(tokenHash, purpose, client);

        if (consumedBy !== user.userId) {
            throw new InvalidLinkError();
        }

        if (!(await save(user.userId, passwordHash, client))) {
            throw new InvalidLinkError();
        }

        return startSession(user, client);
    });
}

export async function completeSignup(token: string, password: string): Promise<SessionResult> {
    return setPasswordFromLink(token, "verify_email", password, finishAccount);
}

// An unfinished sign-up has no password to reset, so it gets a new sign-up link instead.
export async function requestPasswordReset(email: string): Promise<void> {
    const user = await findUserByEmail(normaliseEmail(email));

    if (!user) {
        return;
    }

    if (user.emailVerifiedAt === null) {
        const token = await issueLinkToken(user.userId, "verify_email", SIGNUP_LINK_TTL_MS);
        await sendFinishSignupEmail(user.email, user.name, token);
        return;
    }

    const token = await issueLinkToken(user.userId, "reset_password", RESET_LINK_TTL_MS);
    await sendResetPasswordEmail(user.email, user.name, token);
}

// Signs out every other session, since a reset often means the old password leaked.
export async function resetPassword(token: string, password: string): Promise<SessionResult> {
    const result = await setPasswordFromLink(
        token,
        "reset_password",
        password,
        async (userId, passwordHash, client) => {
            if (!(await replacePassword(userId, passwordHash, client))) {
                return false;
            }

            await revokeSessionsForUser(userId, client);
            return true;
        },
    );

    // The password has already changed, so a failed notice shouldn't fail the request.
    try {
        await sendPasswordChangedEmail(result.user.email, result.user.name);
    } catch (error) {
        logger.error({ err: error }, "Failed to send the password-changed email");
    }

    return result;
}

type LoginUserInput = {
    email: string;
    password: string;
};

// An account that hasn't finished sign-up has no password, so it fails here like a wrong one.
export async function loginUser(input: LoginUserInput): Promise<SessionResult> {
    const user = await findUserByEmail(normaliseEmail(input.email));

    const passwordValid = await argon2.verify(
        user?.passwordHash ?? DUMMY_PASSWORD_HASH,
        input.password,
    );

    if (!user || !passwordValid) {
        throw new UnauthorizedError("Invalid email or password");
    }

    return startSession(toPublicUser(user));
}

export async function logoutUser(sessionToken: string): Promise<void> {
    await revokeSession(hashToken(sessionToken));
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await findUserById(userId);

    if (!user) {
        throw new UnauthorizedError("Not authenticated");
    }

    return user;
}

export async function deleteAccount(userId: string): Promise<void> {
    await withTransaction(async (client) => {
        await revokeSessionsForUser(userId, client);
        await deleteUser(userId, client);
    });
}
