import argon2 from "argon2";

import { ValidationError } from "../../lib/errors.js";
import { findUserById } from "../../repositories/users.repository.js";
import type { UserRecord } from "../../types/user.js";

// Shared by profile.service.ts and auth.service.ts
export async function verifyCurrentPassword(
    userId: string,
    currentPassword: string,
): Promise<UserRecord> {
    const user = await findUserById(userId);

    if (!user?.passwordHash) {
        throw new ValidationError("Current password is incorrect");
    }

    if (!(await argon2.verify(user.passwordHash, currentPassword))) {
        throw new ValidationError("Current password is incorrect");
    }

    return user;
}
