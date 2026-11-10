import type { TaskStatus } from "shared";

// Display text for each task status (the database stores the short codes).
export const STATUS_LABELS: Record<TaskStatus, string> = {
    todo: "To do",
    in_progress: "In progress",
    done: "Done",
};
