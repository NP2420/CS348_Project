import { createHash, randomBytes } from "node:crypto";
import argon2 from "argon2";

import {
    createSession,
    revokeSession,
    revokeSessionsForUser,
} from "../../repositories/sessions.repository.js";

import {
    createUser,
    deleteUser,
    findUserByEmail,
    findUserById,
} from "../../repositories/users.repository.js";

import { config } from "../../config/index.js";
import { withTransaction } from "../../db/transactions.js";
import { UnauthorizedError } from "../../lib/errors.js";
import type { PublicUser, UserRecord } from "../../types/user.js";

// Use a dummy Argon2 hash when the user does not exist to reduce timing differences.
const DUMMY_PASSWORD_HASH = await argon2.hash(
    randomBytes(32).toString("hex")
);

// Type conversion
function toPublicUser(user: UserRecord): PublicUser {
    return {
        userId: user.userId,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
    };
}

// Use SHA-256 hash function to generate session token
export function hashSessionToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

function normaliseEmail(email: string): string {
    return email.trim().toLowerCase();
}

type RegisterUserInput = {
    name: string;
    email: string;
    password: string;
};

// Hash password and create user
export async function registerUser(
    input: RegisterUserInput
): Promise<PublicUser> {

    // Contains Hash & Salt
    const passwordHash = await argon2.hash(input.password);

    const user = await createUser(
        input.name.trim(),
        normaliseEmail(input.email),
        passwordHash
    );

    return toPublicUser(user);
}

type LoginUserInput = {
    email: string;
    password: string;
};

type LoginResult = {
    user: PublicUser;
    sessionToken: string;
    expiresAt: Date;
};

// Auth and establish new session
export async function loginUser(input: LoginUserInput): Promise<LoginResult> {
    const user = await findUserByEmail(normaliseEmail(input.email));

    const passwordValid = await argon2.verify(
        user?.passwordHash ?? DUMMY_PASSWORD_HASH,
        input.password
    );

    if (!user || !passwordValid) {
        throw new UnauthorizedError("Invalid email or password");
    }

    const sessionToken = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + config.session.ttlMs);

    await createSession(hashSessionToken(sessionToken), user.userId, expiresAt);

    return {
        user: toPublicUser(user),
        sessionToken,
        expiresAt,
    };
}

// End the current session by revoking its stored token hash.
export async function logoutUser(sessionToken: string): Promise<void> {
    await revokeSession(hashSessionToken(sessionToken));
}

// Retrieve the authenticated user's public information.
export async function getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await findUserById(userId);

    if (!user) {
        throw new UnauthorizedError("Not authenticated");
    }

    return toPublicUser(user);
}

// Delete the user's account and invalidate all of their sessions as one atomic operation.
export async function deleteAccount(userId: string): Promise<void> {
    await withTransaction(async (client) => {
        await revokeSessionsForUser(userId, client);
        await deleteUser(userId, client);
    });
}