import { useCallback, useMemo, useState, type ReactNode } from "react";

import { TaskDraftsContext } from "./task-drafts-context.js";
import type { TaskDraft } from "./task-form-values.js";

// Keeps unsaved task edits while the task panel is closed, so clicking away doesn't
// lose them. They live only in memory: a reload or signing out throws them away.
export function TaskDraftsProvider({ children }: { children: ReactNode }) {
    const [drafts, setDrafts] = useState<ReadonlyMap<string, TaskDraft>>(new Map());

    const setDraft = useCallback((key: string, draft: TaskDraft | null) => {
        setDrafts((current) => {
            const next = new Map(current);

            if (draft && Object.keys(draft).length > 0) {
                next.set(key, draft);
            } else if (!next.delete(key)) {
                // Nothing was stored, so keep the same map and skip a re-render.
                return current;
            }

            return next;
        });
    }, []);

    const value = useMemo(() => ({ drafts, setDraft }), [drafts, setDraft]);

    return <TaskDraftsContext value={value}>{children}</TaskDraftsContext>;
}
