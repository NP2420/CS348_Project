import { taskResponse, tasksResponse, type CreateTaskBody, type UpdateTaskBody } from "shared";
import { z } from "zod";

import { apiFetch } from "./client.js";

const empty = z.undefined();

export async function fetchTasks() {
    return apiFetch("/tasks", tasksResponse);
}

export async function createTask(input: CreateTaskBody) {
    return apiFetch("/tasks", taskResponse, { method: "POST", body: input });
}

export async function updateTask(id: string, input: UpdateTaskBody) {
    return apiFetch(`/tasks/${encodeURIComponent(id)}`, taskResponse, {
        method: "PUT",
        body: input,
    });
}

export async function deleteTask(id: string) {
    return apiFetch(`/tasks/${encodeURIComponent(id)}`, empty, { method: "DELETE" });
}
