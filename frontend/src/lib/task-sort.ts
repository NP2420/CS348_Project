import type { TaskDto, TaskStatus } from "shared";

export type SortKey = "title" | "category" | "priority" | "due" | "estimate" | "status";
export type SortDirection = "asc" | "desc";
export type Sort = { key: SortKey; direction: SortDirection } | null;

const STATUS_ORDER: Record<TaskStatus, number> = { todo: 0, in_progress: 1, done: 2 };

// The value a column sorts by; null means "no value" (always sorted last).
function sortValue(task: TaskDto, key: SortKey): string | number | null {
    switch (key) {
        case "title":
            return task.title;
        case "category":
            return task.categoryName;
        case "priority":
            return task.priority;
        case "due":
            return task.dueAt === null ? null : Date.parse(task.dueAt);
        case "estimate":
            return task.estMinutes;
        case "status":
            return STATUS_ORDER[task.status];
    }
}

const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

// Returns a new sorted array. Tasks with no value for the column go last in
// both directions; ties keep their original (server) order.
export function sortTasks(tasks: readonly TaskDto[], sort: Sort): TaskDto[] {
    if (sort === null) {
        return [...tasks];
    }

    const factor = sort.direction === "asc" ? 1 : -1;

    return tasks
        .map((task, index) => ({ task, index, value: sortValue(task, sort.key) }))
        .sort((a, b) => {
            if (a.value === null || b.value === null) {
                if (a.value === b.value) return a.index - b.index;
                return a.value === null ? 1 : -1;
            }

            const result =
                typeof a.value === "string" && typeof b.value === "string"
                    ? collator.compare(a.value, b.value)
                    : Number(a.value) - Number(b.value);

            return result === 0 ? a.index - b.index : result * factor;
        })
        .map((entry) => entry.task);
}

// Clicking a column header cycles: ascending → descending → original order.
export function nextSort(current: Sort, key: SortKey): Sort {
    if (current?.key !== key) {
        return { key, direction: "asc" };
    }

    return current.direction === "asc" ? { key, direction: "desc" } : null;
}
