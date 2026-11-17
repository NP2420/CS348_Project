import type { TaskDto, TaskStatus } from "shared";

import { isoToDueDateInput } from "../../lib/dates.js";

// What the task form's inputs hold. They stay strings, as the inputs give them,
// until the form is submitted and they are converted to the API's types.
export type TaskFormValues = {
    title: string;
    notes: string;
    categoryId: string;
    priority: string;
    estMinutes: string;
    dueDate: string;
    status: TaskStatus;
};

// Unsaved edits: only the fields that differ from what is saved.
export type TaskDraft = Partial<TaskFormValues>;

// The form's starting values: the saved task, or the defaults for a new one.
export function taskFormValues(task?: TaskDto, defaultCategoryId?: string): TaskFormValues {
    return {
        title: task?.title ?? "",
        notes: task?.notes ?? "",
        categoryId: task ? (task.categoryId ?? "") : (defaultCategoryId ?? ""),
        priority: String(task?.priority ?? 3),
        estMinutes: task?.estMinutes == null ? "" : String(task.estMinutes),
        dueDate: isoToDueDateInput(task?.dueAt ?? null),
        status: task?.status ?? "todo",
    };
}

export function changedFields(saved: TaskFormValues, values: TaskFormValues): TaskDraft {
    const draft: TaskDraft = {};

    for (const field of Object.keys(values) as (keyof TaskFormValues)[]) {
        if (values[field] !== saved[field]) {
            Object.assign(draft, { [field]: values[field] });
        }
    }

    return draft;
}

// The part of a stored draft that still differs from what is saved. A field can
// stop differing when the same change is saved elsewhere (e.g. ticking the task off).
export function unsavedChanges(
    draft: TaskDraft | undefined,
    saved: TaskFormValues,
): TaskDraft | undefined {
    if (!draft) {
        return undefined;
    }

    const changes = changedFields(saved, { ...saved, ...draft });

    return Object.keys(changes).length > 0 ? changes : undefined;
}
