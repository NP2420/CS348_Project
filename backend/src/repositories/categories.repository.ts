import { pool } from "../db/pool.js";
import type { Executor } from "../db/executor.js";
import type { CategoryRecord } from "../types/category.js";

// Every category the user owns, alphabetically (case-insensitive).
// Feeds the category drop-downs on the Tasks and Report pages, so the options
// always come from the database rather than a hard-coded list.
export async function listCategoriesForUser(
    userId: string,
    db: Executor = pool,
): Promise<CategoryRecord[]> {
    const result = await db.query<CategoryRecord>(
        `
        SELECT id, name, color
        FROM categories
        WHERE user_id = $1
        ORDER BY lower(name), id
        `,
        [userId],
    );

    return result.rows;
}
