import type { UpdateThemeBody } from "shared";

import { pool } from "../db/pool.js";
import type { Executor } from "../db/executor.js";
import { InternalError } from "../lib/errors.js";
import type { UserSettingsRecord } from "../types/user-settings.js";

const SETTINGS_COLUMNS = `
    user_id          AS "userId",
    theme_mode       AS "themeMode",
    theme_primary    AS "themePrimary",
    theme_accent     AS "themeAccent",
    theme_background AS "themeBackground"
`;

// Called once, at registration. Every other column takes its table default.
export async function createDefaultUserSettings(
    userId: string,
    db: Executor = pool,
): Promise<UserSettingsRecord> {
    const result = await db.query<UserSettingsRecord>(
        `
        INSERT INTO user_settings (user_id)
        VALUES ($1)
        RETURNING ${SETTINGS_COLUMNS}
        `,
        [userId],
    );

    const settings = result.rows[0];

    if (!settings) {
        throw new InternalError("Insert returned no row");
    }

    return settings;
}

export async function findUserSettings(
    userId: string,
    db: Executor = pool,
): Promise<UserSettingsRecord | null> {
    const result = await db.query<UserSettingsRecord>(
        `
        SELECT ${SETTINGS_COLUMNS}
        FROM user_settings
        WHERE user_id = $1
        `,
        [userId],
    );

    return result.rows[0] ?? null;
}

export async function updateUserTheme(
    userId: string,
    theme: UpdateThemeBody,
    db: Executor = pool,
): Promise<UserSettingsRecord> {
    const result = await db.query<UserSettingsRecord>(
        `
        UPDATE user_settings
        SET theme_mode = $2, theme_primary = $3, theme_accent = $4, theme_background = $5
        WHERE user_id = $1
        RETURNING ${SETTINGS_COLUMNS}
        `,
        [userId, theme.mode, theme.primary, theme.accent, theme.background],
    );

    const settings = result.rows[0];

    if (!settings) {
        throw new InternalError("Update returned no row");
    }

    return settings;
}
