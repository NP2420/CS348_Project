import { pool } from "../db/pool.js";
import type { Executor } from "../db/executor.js";
import { InternalError, ValidationError } from "../lib/errors.js";
import { isCheckViolation, isForeignKeyViolation } from "../lib/pg-errors.js";
import type { TaskInput, TaskRecord } from "../types/task.js";

// Columns returned for a task. `t` is the task row, `c` its (optional) category.
// Shared with the report so both return exactly the same task shape.
export const TASK_COLUMNS = `
    t.id,
    t.title,
    t.notes,
    t.priority,
    t.est_minutes  AS "estMinutes",
    t.due_at       AS "dueAt",
    t.status,
    t.completed_at AS "completedAt",
    t.category_id  AS "categoryId",
    c.name         AS "categoryName",
    c.color        AS "categoryColor",
    t.version,
    t.created_at   AS "createdAt",
    t.updated_at   AS "updatedAt"
`;

// Turn database rule violations into 400s the user can act on. The API validates
// input first, so these only fire if something slips past it.
function toValidationError(error: unknown): unknown {
    if (isForeignKeyViolation(error, "tasks_category_owner_fkey")) {
        // The category doesn't exist or belongs to another user.
        return new ValidationError("Category not found", {
            fieldErrors: { categoryId: ["Category not found"] },
        });
    }

    if (isCheckViolation(error)) {
        return new ValidationError("Task data is invalid");
    }

    return error;
}

// All of the user's tasks: open tasks first, then by due date, then priority.
export async function listTasksForUser(userId: string, db: Executor = pool): Promise<TaskRecord[]> {
    const result = await db.query<TaskRecord>(
        `
        SELECT ${TASK_COLUMNS}
        FROM tasks t
        LEFT JOIN categories c ON c.id = t.category_id
        WHERE t.user_id = $1
        ORDER BY t.status = 'done', t.due_at NULLS LAST, t.priority DESC, t.created_at
        `,
        [userId],
    );

    return result.rows;
}

export async function insertTask(
    userId: string,
    input: TaskInput,
    db: Executor = pool,
): Promise<TaskRecord> {
    try {
        // The CTE inserts the row, then the outer SELECT joins in the category so
        // the response has the same shape as the list.
        const result = await db.query<TaskRecord>(
            `
            WITH t AS (
                INSERT INTO tasks
                    (user_id, category_id, title, notes, priority, est_minutes, due_at, status, completed_at)
                VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8::task_status,
                    CASE WHEN $8::task_status = 'done' THEN now() END
                )
                RETURNING *
            )
            SELECT ${TASK_COLUMNS}
            FROM t
            LEFT JOIN categories c ON c.id = t.category_id
            `,
            [
                userId,
                input.categoryId,
                input.title,
                input.notes,
                input.priority,
                input.estMinutes,
                input.dueAt,
                input.status,
            ],
        );

        const task = result.rows[0];

        if (!task) {
            throw new InternalError("Insert returned no row");
        }

        return task;
    } catch (error) {
        throw toValidationError(error);
    }
}

// Replace a task's editable fields, but only if it still has the version the
// client read (optimistic concurrency). Returns null when nothing matched: the
// task doesn't exist for this user, or someone changed it in the meantime.
export async function updateTaskIfVersionMatches(
    userId: string,
    taskId: string,
    version: number,
    input: TaskInput,
    db: Executor = pool,
): Promise<TaskRecord | null> {
    try {
        const result = await db.query<TaskRecord>(
            `
            WITH t AS (
                UPDATE tasks
                SET category_id  = $4,
                    title        = $5,
                    notes        = $6,
                    priority     = $7,
                    est_minutes  = $8,
                    due_at       = $9,
                    status       = $10::task_status,
                    -- Keep the original completion time if it was already done.
                    completed_at = CASE WHEN $10::task_status = 'done'
                                        THEN COALESCE(completed_at, now())
                                   END,
                    version      = version + 1
                WHERE id = $1
                  AND user_id = $2
                  AND version = $3
                RETURNING *
            )
            SELECT ${TASK_COLUMNS}
            FROM t
            LEFT JOIN categories c ON c.id = t.category_id
            `,
            [
                taskId,
                userId,
                version,
                input.categoryId,
                input.title,
                input.notes,
                input.priority,
                input.estMinutes,
                input.dueAt,
                input.status,
            ],
        );

        return result.rows[0] ?? null;
    } catch (error) {
        throw toValidationError(error);
    }
}

export async function taskExistsForUser(
    userId: string,
    taskId: string,
    db: Executor = pool,
): Promise<boolean> {
    const result = await db.query(
        `
        SELECT 1
        FROM tasks
        WHERE id = $1
          AND user_id = $2
        `,
        [taskId, userId],
    );

    return (result.rowCount ?? 0) > 0;
}

// Returns false when there was no such task for this user.
export async function deleteTaskForUser(
    userId: string,
    taskId: string,
    db: Executor = pool,
): Promise<boolean> {
    const result = await db.query(
        `
        DELETE FROM tasks
        WHERE id = $1
          AND user_id = $2
        `,
        [taskId, userId],
    );

    return (result.rowCount ?? 0) > 0;
}
