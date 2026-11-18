import { z } from "zod";

import { task, taskStatus } from "./tasks.schema.js";

const priorityBound = (label: string) =>
    z.coerce
        .number({ error: `${label} must be a number` })
        .int(`${label} must be a whole number`)
        .min(1, `${label} must be between 1 and 5`)
        .max(5, `${label} must be between 1 and 5`);

// GET /api/reports/tasks query string. Every filter is optional. Values arrive as text, so
// priorities are coerced. The due-date bounds are inclusive, and setting either one leaves out
// tasks with no due date.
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

// Totals over the matching tasks. totalMinutes counts tasks without an estimate as 0,
// avgPriority is null when nothing matches, and overdue means not done and due in the past.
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
