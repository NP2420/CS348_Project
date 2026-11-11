import type { TaskDto } from "shared";

import { daysFromToday } from "./dates.js";

export type DailyProgress = {
    /** Tasks finished today. */
    done: number;
    /** Open tasks due today or already overdue. */
    remaining: number;
    /** done + remaining: what "today" asked for, so the bar can fill up to it. */
    total: number;
};

// Open and due today or earlier: the tasks that still count against "today".
export function isDueByToday(task: TaskDto, now: Date = new Date()): boolean {
    return task.status !== "done" && task.dueAt !== null && daysFromToday(task.dueAt, now) <= 0;
}

// How much of today's work is finished. A task finished today counts even if it
// wasn't due yet (finishing early still feels like progress).
export function dailyProgress(tasks: readonly TaskDto[], now: Date = new Date()): DailyProgress {
    let done = 0;
    let remaining = 0;

    for (const task of tasks) {
        if (task.status === "done") {
            if (task.completedAt !== null && daysFromToday(task.completedAt, now) === 0) {
                done += 1;
            }
        } else if (isDueByToday(task, now)) {
            remaining += 1;
        }
    }

    return { done, remaining, total: done + remaining };
}
