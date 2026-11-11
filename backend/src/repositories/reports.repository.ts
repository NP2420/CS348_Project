import type { TaskReportQuery, TaskReportSummary } from "shared";

import type { Executor } from "../db/executor.js";
import type { TaskRecord } from "../types/task.js";
import { TASK_COLUMNS } from "./tasks.repository.js";

type WhereClause = {
    sql: string;
    params: unknown[];
};

// Build the WHERE clause for the report from whichever filters were given.
//
// Only fixed, hand-written SQL fragments are added to the query text; every
// value the user chose goes into `params` and is referenced as $1, $2, ...
// so user input is never part of the SQL string (no SQL injection).
// The first condition always limits rows to the signed-in user.
function buildWhere(userId: string, filters: TaskReportQuery): WhereClause {
    const conditions: string[] = [];
    const params: unknown[] = [];

    // Adds one condition. `fragment` receives the placeholder (e.g. "$3")
    // for the value that was just added to params.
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

    // A date filter only matches tasks that have a due date (NULL fails both).
    if (filters.dueFrom !== undefined) {
        add((p) => `t.due_at >= ${p}`, filters.dueFrom);
    }

    if (filters.dueTo !== undefined) {
        add((p) => `t.due_at <= ${p}`, filters.dueTo);
    }

    return { sql: conditions.join("\n          AND "), params };
}

// The tasks that match the filters, soonest due first, then highest priority.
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
        ORDER BY t.status = 'done', t.due_at NULLS LAST, t.priority DESC, t.created_at
        `,
        where.params,
    );

    return result.rows;
}

// Totals for the same filters, computed by the database in one pass.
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

    // An aggregate without GROUP BY always returns exactly one row.
    const summary = result.rows[0];

    if (!summary) {
        throw new Error("Summary query returned no row");
    }

    return summary;
}
