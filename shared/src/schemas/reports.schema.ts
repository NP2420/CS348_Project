import { z } from "zod";

import { task, taskStatus } from "./tasks.schema.js";

const priorityBound = (label: string) =>
    z.coerce
        .number({ error: `${label} must be a number` })
        .int(`${label} must be a whole number`)
        .min(1, `${label} must be between 1 and 5`)
        .max(5, `${label} must be between 1 and 5`);

// Filters for GET /api/reports/tasks, sent as query-string parameters.
// Every filter is optional: leaving one out means "don't filter on this".
// Query strings are always text, so numbers are coerced from strings.
export const taskReportQuery = z
    .object({
        priorityMin: priorityBound("Minimum priority").optional(),
        priorityMax: priorityBound("Maximum priority").optional(),
        categoryId: z.uuid({ error: "Category is invalid" }).optional(),
        status: taskStatus.optional(),
        dueFrom: z.iso.datetime({ offset: true, error: "Start date is invalid" }).optional(),
        dueTo: z.iso.datetime({ offset: true, error: "End date is invalid" }).optional(),
    })
    .refine(
        (q) =>
            q.priorityMin === undefined ||
            q.priorityMax === undefined ||
            q.priorityMin <= q.priorityMax,
        { message: "Minimum priority can't be above maximum priority", path: ["priorityMax"] },
    )
    .refine(
        (q) =>
            q.dueFrom === undefined ||
            q.dueTo === undefined ||
            new Date(q.dueFrom) <= new Date(q.dueTo),
        { message: "Start date must be on or before end date", path: ["dueTo"] },
    );

export type TaskReportQuery = z.infer<typeof taskReportQuery>;

// Totals over every task that matches the filters, computed in SQL.
export const taskReportSummary = z.object({
    count: z.int(),
    totalMinutes: z.int(),
    avgPriority: z.number().nullable(),
    doneCount: z.int(),
    overdueCount: z.int(),
});

export type TaskReportSummary = z.infer<typeof taskReportSummary>;

export const taskReportResponse = z.object({
    summary: taskReportSummary,
    tasks: z.array(task),
});

export type TaskReportResponse = z.infer<typeof taskReportResponse>;
