import request from "supertest";
import { taskResponse, type CreateTaskBody, type TaskDto } from "shared";

import { app } from "./app.js";

export function taskBody(overrides: Partial<CreateTaskBody> = {}): CreateTaskBody {
    return {
        title: "Write lab report",
        notes: null,
        categoryId: null,
        priority: 3,
        estMinutes: 60,
        dueAt: null,
        status: "todo",
        ...overrides,
    };
}

// Create a task through the API and return it as the API sent it back.
export async function createTask(
    cookie: string,
    overrides: Partial<CreateTaskBody> = {},
): Promise<TaskDto> {
    const res = await request(app)
        .post("/api/tasks")
        .set("Cookie", cookie)
        .send(taskBody(overrides));

    if (res.status !== 201) {
        throw new Error(`Create task failed: ${String(res.status)} ${JSON.stringify(res.body)}`);
    }

    return taskResponse.parse(res.body).task;
}

// An ISO timestamp `days` from now.
export function daysFromNow(days: number): string {
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}
