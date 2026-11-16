import type { TaskReportQuery, TaskReportSummary } from "shared";

import type { Executor } from "../../db/executor.js";
import type { TaskRecord } from "../tasks/task.types.js";
import { TASK_COLUMNS } from "../tasks/task.columns.js";

type WhereClause = {
    sql: string;
    params: unknown[];
};

// Build parameterized report filters, always scoped to the signed-in user.
// User-supplied values are passed separately from the SQL (to prevent SQL injection)
function buildWhere(userId: string, filters: TaskReportQuery): WhereClause {
    const conditions: string[] = [];
    const params: unknown[] = [];

    // Add a condition using the placeholder for its parameter.
    function add(fragment: (placeholder: string) => string, value: unknown): void {
        params.push(value);
        conditions.push(fragment(`$${String(params.length)}`));
    }

    add((p) => `t.user_id = ${p}`, userId);

    if (filters.priorityMin !== undefined) {
        add((p) => `t.priority >= ${p}`, filters.priorityMin);
    }

    if (filters.priorityMax !== undefined) {
        add((p) => `t.priority <= ${p}`, filters.priorityMax);
    }

    if (filters.categoryId !== undefined) {
        add((p) => `t.category_id = ${p}`, filters.categoryId);
    }

    if (filters.status !== undefined) {
        add((p) => `t.status = ${p}::task_status`, filters.status);
    }

    // Date filters exclude tasks without a due date.
    if (filters.dueFrom !== undefined) {
        add((p) => `t.due_at >= ${p}`, filters.dueFrom);
    }

    if (filters.dueTo !== undefined) {
        add((p) => `t.due_at <= ${p}`, filters.dueTo);
    }

    return { sql: conditions.join("\n          AND "), params };
}

// Return matching tasks ordered by due date, then priority.
export async function findReportTasks(
    userId: string,
    filters: TaskReportQuery,
    db: Executor,
): Promise<TaskRecord[]> {
    const where = buildWhere(userId, filters);

    const result = await db.query<TaskRecord>(
        `
        SELECT ${TASK_COLUMNS}
        FROM tasks t
        LEFT JOIN categories c ON c.id = t.category_id
        WHERE ${where.sql}
        ORDER BY t.due_at NULLS LAST, t.priority DESC, t.created_at
        `,
        where.params,
    );

    return result.rows;
}

// Summarize matching tasks in a single database query.
export async function summarizeReportTasks(
    userId: string,
    filters: TaskReportQuery,
    db: Executor,
): Promise<TaskReportSummary> {
    const where = buildWhere(userId, filters);

    const result = await db.query<TaskReportSummary>(
        `
        SELECT
            count(*)::int                                       AS "count",
            COALESCE(sum(t.est_minutes), 0)::int                AS "totalMinutes",
            round(avg(t.priority), 2)::float8                   AS "avgPriority",
            count(*) FILTER (WHERE t.status = 'done')::int      AS "doneCount",
            count(*) FILTER (
                WHERE t.status <> 'done' AND t.due_at < now()
            )::int                                              AS "overdueCount"
        FROM tasks t
        WHERE ${where.sql}
        `,
        where.params,
    );

    const summary = result.rows[0];

    if (!summary) {
        throw new Error("Summary query returned no row");
    }

    return summary;
}
