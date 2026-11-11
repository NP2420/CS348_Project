import type { TaskDto } from "shared";

import { daysFromToday } from "./dates.js";
import { STATUS_LABELS } from "./task-labels.js";

export type GroupBy = "none" | "category" | "priority" | "due" | "status";

export const GROUP_BY_OPTIONS: { value: GroupBy; label: string }[] = [
    { value: "none", label: "No grouping" },
    { value: "category", label: "Group by category" },
    { value: "priority", label: "Group by priority" },
    { value: "due", label: "Group by due date" },
    { value: "status", label: "Group by status" },
];

export const isGroupBy = (value: unknown): value is GroupBy =>
    GROUP_BY_OPTIONS.some((option) => option.value === value);

export type TaskGroup = {
    /** Stable id, used to remember which groups are collapsed. */
    key: string;
    label: string;
    /** A color dot for the group header (categories only). */
    color: string | null;
    tasks: TaskDto[];
};

const PRIORITY_LABELS: Record<number, string> = {
    5: "Priority 5 · highest",
    4: "Priority 4",
    3: "Priority 3",
    2: "Priority 2",
    1: "Priority 1 · lowest",
};

// The due-date buckets, in the order they are shown. Finished tasks get their own
// bucket at the end, so an old finished task never looks overdue.
const DUE_BUCKETS = ["overdue", "today", "tomorrow", "week", "later", "none", "done"] as const;

type DueBucket = (typeof DUE_BUCKETS)[number];

const DUE_BUCKET_LABELS: Record<DueBucket, string> = {
    overdue: "Overdue",
    today: "Today",
    tomorrow: "Tomorrow",
    week: "Next 7 days",
    later: "Later",
    none: "No due date",
    done: "Done",
};

function dueBucket(task: TaskDto, now: Date): DueBucket {
    if (task.status === "done") {
        return "done";
    }

    if (task.dueAt === null) {
        return "none";
    }

    const days = daysFromToday(task.dueAt, now);

    if (days < 0) {
        return "overdue";
    }

    if (days === 0) {
        return "today";
    }

    if (days === 1) {
        return "tomorrow";
    }

    return days <= 7 ? "week" : "later";
}

// Split tasks into the sections of a "group by" view. Tasks keep their incoming
// order inside each group, so any sorting done beforehand carries through. Groups
// with no tasks are left out.
export function groupTasks(
    tasks: readonly TaskDto[],
    by: Exclude<GroupBy, "none">,
    now: Date = new Date(),
): TaskGroup[] {
    const groups = new Map<string, TaskGroup>();
    const add = (id: string, label: string, color: string | null, task: TaskDto) => {
        const key = `${by}:${id}`;
        const group = groups.get(key) ?? { key, label, color, tasks: [] };

        group.tasks.push(task);
        groups.set(key, group);
    };

    for (const task of tasks) {
        switch (by) {
            case "category":
                add(
                    task.categoryId ?? "none",
                    task.categoryName ?? "No category",
                    task.categoryColor,
                    task,
                );
                break;
            case "priority":
                add(String(task.priority), PRIORITY_LABELS[task.priority] ?? "", null, task);
                break;
            case "status":
                add(task.status, STATUS_LABELS[task.status], null, task);
                break;
            case "due": {
                const bucket = dueBucket(task, now);

                add(bucket, DUE_BUCKET_LABELS[bucket], null, task);
                break;
            }
        }
    }

    const all = [...groups.values()];

    switch (by) {
        case "category": {
            // A-Z by name, with "No category" last.
            const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

            return all.sort((a, b) => {
                const aNone = a.key.endsWith(":none");
                const bNone = b.key.endsWith(":none");

                return aNone === bNone ? collator.compare(a.label, b.label) : aNone ? 1 : -1;
            });
        }
        case "priority":
            return all.sort((a, b) => Number(b.key.slice(9)) - Number(a.key.slice(9)));
        case "status": {
            const order = Object.keys(STATUS_LABELS);

            return all.sort(
                (a, b) => order.indexOf(a.key.slice(7)) - order.indexOf(b.key.slice(7)),
            );
        }
        case "due":
            return all.sort(
                (a, b) =>
                    DUE_BUCKETS.indexOf(a.key.slice(4) as DueBucket) -
                    DUE_BUCKETS.indexOf(b.key.slice(4) as DueBucket),
            );
    }
}
