import { createContext, useContext } from "react";

import type { TaskDraft } from "./task-form-values.js";

// The draft key for the new-task form; edits to a saved task use the task's id.
export const NEW_TASK_DRAFT = "new";

export type TaskDrafts = {
    drafts: ReadonlyMap<string, TaskDraft>;
    /** Store a draft, or forget it (null, or a draft with no changed fields). */
    setDraft: (key: string, draft: TaskDraft | null) => void;
};

export const TaskDraftsContext = createContext<TaskDrafts | null>(null);

// Unsaved task edits, from any component inside <TaskDraftsProvider>.
export function useTaskDrafts(): TaskDrafts {
    const context = useContext(TaskDraftsContext);

    if (!context) {
        throw new Error("useTaskDrafts must be used inside <TaskDraftsProvider>");
    }

    return context;
}
