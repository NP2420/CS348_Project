import type { TaskStatus } from "shared";

// A task row as the repository returns it (category name/color joined in).
export type TaskRecord = {
    id: string;
    title: string;
    notes: string | null;
    priority: number;
    estMinutes: number | null;
    dueAt: Date | null;
    status: TaskStatus;
    completedAt: Date | null;
    categoryId: string | null;
    categoryName: string | null;
    categoryColor: string | null;
    version: number;
    createdAt: Date;
    updatedAt: Date;
};

// The editable fields, already validated by the shared zod schema.
export type TaskInput = {
    title: string;
    notes: string | null;
    priority: number;
    estMinutes: number | null;
    dueAt: string | null;
    status: TaskStatus;
    categoryId: string | null;
};
