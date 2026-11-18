import { z } from "zod";

// Must match the task_status enum in the database.
export const taskStatus = z.enum(["todo", "in_progress", "done"]);

export type TaskStatus = z.infer<typeof taskStatus>;

// Everything a user can set on a task. Matches the CHECKs on the tasks table.
const taskFields = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Title is required")
        .max(200, "Title must be 200 characters or fewer"),
    notes: z.string().max(2000, "Notes must be 2000 characters or fewer").nullable(),
    priority: z
        .int({ error: "Priority must be a whole number" })
        .min(1, "Priority must be between 1 and 5")
        .max(5, "Priority must be between 1 and 5"),
    estMinutes: z
        .int({ error: "Estimate must be a whole number of minutes" })
        .min(1, "Estimate must be at least 1 minute")
        .max(1440, "Estimate must be at most 1440 minutes (one day)")
        .nullable(),
    dueAt: z.iso.datetime({ offset: true, error: "Due date is invalid" }).nullable(),
    status: taskStatus,
    categoryId: z.uuid({ error: "Category is invalid" }).nullable(),
});

// POST /api/tasks.
export const createTaskBody = taskFields;

export type CreateTaskBody = z.infer<typeof createTaskBody>;

// PUT /api/tasks/:id. Replaces every field, so send null to clear one. `version` must match the
// stored version, or the update is rejected with 409, so an edit from stale data can't
// overwrite newer changes.
export const updateTaskBody = taskFields.extend({
    version: z.int().min(1),
});

export type UpdateTaskBody = z.infer<typeof updateTaskBody>;

// :id in /api/tasks/:id.
export const taskIdParams = z.object({
    id: z.uuid({ error: "Task id is invalid" }),
});

// A task as the API returns it, with its category's name and color joined in.
export const task = taskFields.extend({
    id: z.uuid(),
    categoryName: z.string().nullable(),
    categoryColor: z.string().nullable(),
    completedAt: z.iso.datetime({ offset: true }).nullable(),
    version: z.int(),
    createdAt: z.iso.datetime({ offset: true }),
    updatedAt: z.iso.datetime({ offset: true }),
});

export type TaskDto = z.infer<typeof task>;

export const taskResponse = z.object({ task });

export const tasksResponse = z.object({ tasks: z.array(task) });
