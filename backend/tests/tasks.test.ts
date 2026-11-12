import request from "supertest";
import { taskResponse, tasksResponse } from "shared";
import { describe, expect, it } from "vitest";

import { pool } from "../src/db/pool.js";
import { app } from "./helpers/app.js";
import { createTask, daysFromNow, taskBody } from "./helpers/tasks.js";
import { createCategory, createLoggedInUser } from "./helpers/users.js";

describe("tasks API: authentication", () => {
    it.each([
        ["get", "/api/tasks"],
        ["post", "/api/tasks"],
        ["put", "/api/tasks/00000000-0000-0000-0000-000000000000"],
        ["delete", "/api/tasks/00000000-0000-0000-0000-000000000000"],
    ] as const)("%s %s requires a session", async (method, path) => {
        const res = await request(app)[method](path);

        expect(res.status).toBe(401);
    });
});

describe("POST /api/tasks", () => {
    it("creates a task and joins its category", async () => {
        const user = await createLoggedInUser();
        const chem = await createCategory(user.userId, "Chemistry");

        const res = await request(app)
            .post("/api/tasks")
            .set("Cookie", user.cookie)
            .send(taskBody({ title: "  Redo problem set 3  ", categoryId: chem, priority: 5 }));

        expect(res.status).toBe(201);
        const { task } = taskResponse.parse(res.body);
        expect(task).toMatchObject({
            title: "Redo problem set 3", // trimmed
            categoryId: chem,
            categoryName: "Chemistry",
            priority: 5,
            status: "todo",
            completedAt: null,
            version: 1,
        });
    });

    it("sets completedAt when a task is created as done", async () => {
        const user = await createLoggedInUser();

        const task = await createTask(user.cookie, { status: "done" });

        expect(task.completedAt).not.toBeNull();
    });

    it.each([
        ["a blank title", { title: "   " }, "title"],
        ["priority above 5", { priority: 9 }, "priority"],
        ["priority below 1", { priority: 0 }, "priority"],
        ["a fractional estimate", { estMinutes: 1.5 }, "estMinutes"],
        ["an estimate over a day", { estMinutes: 1441 }, "estMinutes"],
        ["an unknown status", { status: "archived" }, "status"],
        ["a malformed due date", { dueAt: "next tuesday" }, "dueAt"],
        ["a malformed category id", { categoryId: "not-a-uuid" }, "categoryId"],
    ])("rejects %s with a field error", async (_label, overrides, field) => {
        const user = await createLoggedInUser();

        const res = await request(app)
            .post("/api/tasks")
            .set("Cookie", user.cookie)
            .send({ ...taskBody(), ...overrides });

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors).toHaveProperty(field);
    });

    it("rejects another user's category (composite foreign key)", async () => {
        const alice = await createLoggedInUser();
        const bob = await createLoggedInUser();
        const bobsCategory = await createCategory(bob.userId, "Physics");

        const res = await request(app)
            .post("/api/tasks")
            .set("Cookie", alice.cookie)
            .send(taskBody({ categoryId: bobsCategory }));

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors).toHaveProperty("categoryId");
    });

    it("stores SQL-looking input as plain text", async () => {
        const user = await createLoggedInUser();
        const title = "x'); DROP TABLE tasks; --";

        const task = await createTask(user.cookie, { title });

        expect(task.title).toBe(title);
        const count = await pool.query("SELECT count(*)::int AS n FROM tasks");
        expect(count.rows[0]).toEqual({ n: 1 });
    });

    it("returns 400 for malformed JSON instead of a server error", async () => {
        const user = await createLoggedInUser();

        const res = await request(app)
            .post("/api/tasks")
            .set("Cookie", user.cookie)
            .set("Content-Type", "application/json")
            .send("{ not json");

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("INVALID_JSON");
    });
});

describe("GET /api/tasks", () => {
    it("lists only the user's tasks by due date, whatever their status", async () => {
        const alice = await createLoggedInUser();
        const bob = await createLoggedInUser();
        await createTask(alice.cookie, { title: "later", dueAt: daysFromNow(5) });
        await createTask(alice.cookie, {
            title: "finished",
            status: "done",
            dueAt: daysFromNow(2),
        });
        await createTask(alice.cookie, { title: "sooner", dueAt: daysFromNow(1) });
        await createTask(alice.cookie, { title: "no date" });
        await createTask(bob.cookie, { title: "bob's" });

        const res = await request(app).get("/api/tasks").set("Cookie", alice.cookie);

        expect(res.status).toBe(200);
        const titles = tasksResponse.parse(res.body).tasks.map((t) => t.title);
        expect(titles).toEqual(["sooner", "finished", "later", "no date"]);
    });
});

describe("PUT /api/tasks/:id", () => {
    it("updates the task and increments its version", async () => {
        const user = await createLoggedInUser();
        const task = await createTask(user.cookie);

        const res = await request(app)
            .put(`/api/tasks/${task.id}`)
            .set("Cookie", user.cookie)
            .send({ ...taskBody({ title: "Renamed", priority: 1 }), version: task.version });

        expect(res.status).toBe(200);
        expect(taskResponse.parse(res.body).task).toMatchObject({
            title: "Renamed",
            priority: 1,
            version: 2,
        });
    });

    it("sets completedAt when done, keeps it on later edits, clears it on reopen", async () => {
        const user = await createLoggedInUser();
        const task = await createTask(user.cookie);
        const put = (version: number, status: "todo" | "done", title = "Write lab report") =>
            request(app)
                .put(`/api/tasks/${task.id}`)
                .set("Cookie", user.cookie)
                .send({ ...taskBody({ status, title }), version });

        const done = taskResponse.parse((await put(1, "done")).body).task;
        expect(done.completedAt).not.toBeNull();

        const edited = taskResponse.parse((await put(2, "done", "Renamed")).body).task;
        expect(edited.completedAt).toBe(done.completedAt);

        const reopened = taskResponse.parse((await put(3, "todo")).body).task;
        expect(reopened.completedAt).toBeNull();
        expect(reopened.version).toBe(4);
    });

    it("rejects an edit made from a stale version with 409", async () => {
        const user = await createLoggedInUser();
        const task = await createTask(user.cookie);
        const edit = (title: string) =>
            request(app)
                .put(`/api/tasks/${task.id}`)
                .set("Cookie", user.cookie)
                .send({ ...taskBody({ title }), version: task.version });

        expect((await edit("First tab")).status).toBe(200);
        const stale = await edit("Second tab");

        expect(stale.status).toBe(409);
        const stored = await pool.query("SELECT title FROM tasks WHERE id = $1", [task.id]);
        expect(stored.rows[0]).toEqual({ title: "First tab" });
    });

    it("answers 404 for another user's task and leaves it unchanged", async () => {
        const alice = await createLoggedInUser();
        const bob = await createLoggedInUser();
        const task = await createTask(alice.cookie);

        const res = await request(app)
            .put(`/api/tasks/${task.id}`)
            .set("Cookie", bob.cookie)
            .send({ ...taskBody({ title: "Hijacked" }), version: task.version });

        expect(res.status).toBe(404);
        const stored = await pool.query("SELECT title FROM tasks WHERE id = $1", [task.id]);
        expect(stored.rows[0]).toEqual({ title: task.title });
    });

    it("rejects a malformed id with 400", async () => {
        const user = await createLoggedInUser();

        const res = await request(app)
            .put("/api/tasks/not-a-uuid")
            .set("Cookie", user.cookie)
            .send({ ...taskBody(), version: 1 });

        expect(res.status).toBe(400);
    });
});

describe("DELETE /api/tasks/:id", () => {
    it("deletes the task; a second delete is 404", async () => {
        const user = await createLoggedInUser();
        const task = await createTask(user.cookie);
        const del = () => request(app).delete(`/api/tasks/${task.id}`).set("Cookie", user.cookie);

        expect((await del()).status).toBe(204);
        expect((await del()).status).toBe(404);
    });

    it("cannot delete another user's task", async () => {
        const alice = await createLoggedInUser();
        const bob = await createLoggedInUser();
        const task = await createTask(alice.cookie);

        const res = await request(app).delete(`/api/tasks/${task.id}`).set("Cookie", bob.cookie);

        expect(res.status).toBe(404);
        const stored = await pool.query("SELECT count(*)::int AS n FROM tasks");
        expect(stored.rows[0]).toEqual({ n: 1 });
    });
});

describe("categories and tasks in the database", () => {
    it("deleting a category un-categorizes its tasks but keeps their owner", async () => {
        const user = await createLoggedInUser();
        const chem = await createCategory(user.userId, "Chemistry");
        const task = await createTask(user.cookie, { categoryId: chem });

        await pool.query("DELETE FROM categories WHERE id = $1", [chem]);

        const stored = await pool.query(
            'SELECT category_id AS "categoryId", user_id AS "userId" FROM tasks WHERE id = $1',
            [task.id],
        );
        expect(stored.rows[0]).toEqual({ categoryId: null, userId: user.userId });
    });
});
