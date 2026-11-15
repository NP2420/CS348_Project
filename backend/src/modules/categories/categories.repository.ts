import type { CreateCategoryBody, UpdateCategoryBody } from "shared";

import { ConflictError, InternalError } from "../../lib/errors.js";
import { isUniqueViolation } from "../../lib/postgres-errors.js";
import { pool } from "../../db/pool.js";
import type { Executor } from "../../db/executor.js";
import type { CategoryRecord } from "./category.types.js";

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

// Insert a category for the user. The unique index on (user_id, lower(name))
// is what enforces "no duplicate names, ignoring case", so two simultaneous
// requests cannot both succeed; the violation is turned into a 409 here.
export async function insertCategory(
    userId: string,
    input: CreateCategoryBody,
    db: Executor = pool,
): Promise<CategoryRecord> {
    try {
        const result = await db.query<CategoryRecord>(
            `
            INSERT INTO categories (user_id, name, color)
            VALUES ($1, $2, $3)
            RETURNING id, name, color
            `,
            [userId, input.name, input.color],
        );
        const row = result.rows[0];

        if (!row) {
            throw new InternalError("Insert returned no row");
        }

        return row;
    } catch (error) {
        if (isUniqueViolation(error, "categories_user_name_key")) {
            throw new ConflictError("You already have a category with that name");
        }

        throw error;
    }
}

// Rename or recolor one of the user's categories. Returns null when the user has
// no such category (including another user's id), so the caller can answer 404.
export async function updateCategoryForUser(
    userId: string,
    categoryId: string,
    input: UpdateCategoryBody,
    db: Executor = pool,
): Promise<CategoryRecord | null> {
    try {
        const result = await db.query<CategoryRecord>(
            `
            UPDATE categories
            SET name = $3, color = $4
            WHERE id = $1 AND user_id = $2
            RETURNING id, name, color
            `,
            [categoryId, userId, input.name, input.color],
        );

        return result.rows[0] ?? null;
    } catch (error) {
        if (isUniqueViolation(error, "categories_user_name_key")) {
            throw new ConflictError("You already have a category with that name");
        }

        throw error;
    }
}

// Delete one of the user's categories; true if a row was removed. The tasks that
// used it are kept: the composite foreign key sets only their category_id to NULL
// (ON DELETE SET NULL (category_id)), so they become "No category".
export async function deleteCategoryForUser(
    userId: string,
    categoryId: string,
    db: Executor = pool,
): Promise<boolean> {
    const result = await db.query("DELETE FROM categories WHERE id = $1 AND user_id = $2", [
        categoryId,
        userId,
    ]);

    return (result.rowCount ?? 0) > 0;
}
