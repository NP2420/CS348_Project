import type { UpdateTaskBody } from "shared";

import { ConflictError, NotFoundError } from "../../lib/errors.js";
import {
    deleteTaskForUser,
    insertTask,
    listTasksForUser,
    taskExistsForUser,
    updateTaskIfVersionMatches,
} from "../../repositories/tasks.repository.js";
import type { TaskInput, TaskRecord } from "../../types/task.js";

export async function listTasks(userId: string): Promise<TaskRecord[]> {
    return listTasksForUser(userId);
}

export async function createTask(userId: string, input: TaskInput): Promise<TaskRecord> {
    return insertTask(userId, input);
}

export async function updateTask(
    userId: string,
    taskId: string,
    input: UpdateTaskBody,
): Promise<TaskRecord> {
    const { version, ...fields } = input;
    const updated = await updateTaskIfVersionMatches(userId, taskId, version, fields);

    if (updated) {
        return updated;
    }

    // Nothing was updated: find out why so the client gets the right status.
    if (!(await taskExistsForUser(userId, taskId))) {
        // Also covers another user's task: we never reveal that it exists.
        throw new NotFoundError("Task not found");
    }

    throw new ConflictError(
        "This task was changed since you loaded it. Refresh to see the latest version.",
    );
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
    const deleted = await deleteTaskForUser(userId, taskId);

    if (!deleted) {
        throw new NotFoundError("Task not found");
    }
}
