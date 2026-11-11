import request from "supertest";
import { categoriesResponse, categoryResponse, tasksResponse } from "shared";
import { describe, expect, it } from "vitest";

import { app } from "./helpers/app.js";
import { createTask, taskBody } from "./helpers/tasks.js";
import { createCategory, createLoggedInUser } from "./helpers/users.js";

describe("GET /api/categories", () => {
    it("requires a session", async () => {
        const res = await request(app).get("/api/categories");

        expect(res.status).toBe(401);
    });

    it("returns only the user's own categories, sorted ignoring case", async () => {
        const alice = await createLoggedInUser();
        const bob = await createLoggedInUser();
        await createCategory(alice.userId, "work");
        await createCategory(alice.userId, "Chemistry");
        await createCategory(alice.userId, "CS 348");
        await createCategory(bob.userId, "Bob only");

        const res = await request(app).get("/api/categories").set("Cookie", alice.cookie);

        expect(res.status).toBe(200);
        const names = categoriesResponse.parse(res.body).categories.map((c) => c.name);
        expect(names).toEqual(["Chemistry", "CS 348", "work"]);
    });
});

describe("POST /api/categories", () => {
    it("requires a session", async () => {
        const res = await request(app).post("/api/categories").send({ name: "Work" });

        expect(res.status).toBe(401);
    });

    it("creates a category with the default color and lists it", async () => {
        const alice = await createLoggedInUser();

        const res = await request(app)
            .post("/api/categories")
            .set("Cookie", alice.cookie)
            .send({ name: "  Chemistry  " });

        expect(res.status).toBe(201);
        const { category } = categoryResponse.parse(res.body);
        expect(category.name).toBe("Chemistry");
        expect(category.color).toBe("#6B7280");

        const list = await request(app).get("/api/categories").set("Cookie", alice.cookie);
        expect(categoriesResponse.parse(list.body).categories).toEqual([category]);
    });

    it("stores the chosen color", async () => {
        const alice = await createLoggedInUser();

        const res = await request(app)
            .post("/api/categories")
            .set("Cookie", alice.cookie)
            .send({ name: "Work", color: "#2563EB" });

        expect(res.status).toBe(201);
        expect(categoryResponse.parse(res.body).category.color).toBe("#2563EB");
    });

    it("rejects a duplicate name ignoring case with 409", async () => {
        const alice = await createLoggedInUser();
        await createCategory(alice.userId, "Chemistry");

        const res = await request(app)
            .post("/api/categories")
            .set("Cookie", alice.cookie)
            .send({ name: "chemISTRY" });

        expect(res.status).toBe(409);
    });

    it("lets two users use the same name", async () => {
        const alice = await createLoggedInUser();
        const bob = await createLoggedInUser();
        await createCategory(alice.userId, "Chemistry");

        const res = await request(app)
            .post("/api/categories")
            .set("Cookie", bob.cookie)
            .send({ name: "Chemistry" });

        expect(res.status).toBe(201);
    });

    it.each([
        ["an empty name", { name: "   " }],
        ["a name over 50 characters", { name: "x".repeat(51) }],
        ["a missing name", {}],
        ["a bad color", { name: "Work", color: "blue" }],
    ])("rejects %s with 400", async (_label, body) => {
        const alice = await createLoggedInUser();

        const res = await request(app)
            .post("/api/categories")
            .set("Cookie", alice.cookie)
            .send(body);

        expect(res.status).toBe(400);
    });
});

describe("PUT /api/categories/:id", () => {
    it("requires a session", async () => {
        const res = await request(app)
            .put("/api/categories/00000000-0000-0000-0000-000000000000")
            .send({ name: "X" });

        expect(res.status).toBe(401);
    });

    it("renames and recolors, and tasks show the new name", async () => {
        const alice = await createLoggedInUser();
        const id = await createCategory(alice.userId, "Chem");
        await createTask(alice.cookie, taskBody({ categoryId: id }));

        const res = await request(app)
            .put(`/api/categories/${id}`)
            .set("Cookie", alice.cookie)
            .send({ name: "Chemistry", color: "#DC2626" });

        expect(res.status).toBe(200);
        expect(categoryResponse.parse(res.body).category).toEqual({
            id,
            name: "Chemistry",
            color: "#DC2626",
        });

        const tasks = await request(app).get("/api/tasks").set("Cookie", alice.cookie);
        expect(tasksResponse.parse(tasks.body).tasks[0]?.categoryName).toBe("Chemistry");
    });

    it("allows keeping the same name (only the color changes)", async () => {
        const alice = await createLoggedInUser();
        const id = await createCategory(alice.userId, "Work");

        const res = await request(app)
            .put(`/api/categories/${id}`)
            .set("Cookie", alice.cookie)
            .send({ name: "work", color: "#2563EB" });

        expect(res.status).toBe(200);
    });

    it("rejects renaming onto another of the user's categories with 409", async () => {
        const alice = await createLoggedInUser();
        await createCategory(alice.userId, "Work");
        const id = await createCategory(alice.userId, "Play");

        const res = await request(app)
            .put(`/api/categories/${id}`)
            .set("Cookie", alice.cookie)
            .send({ name: "WORK" });

        expect(res.status).toBe(409);
    });

    it("returns 404 for another user's category and leaves it unchanged", async () => {
        const alice = await createLoggedInUser();
        const bob = await createLoggedInUser();
        const id = await createCategory(bob.userId, "Bob only");

        const res = await request(app)
            .put(`/api/categories/${id}`)
            .set("Cookie", alice.cookie)
            .send({ name: "Hijacked" });

        expect(res.status).toBe(404);
        const list = await request(app).get("/api/categories").set("Cookie", bob.cookie);
        expect(categoriesResponse.parse(list.body).categories[0]?.name).toBe("Bob only");
    });

    it("rejects a bad id and a bad body with 400", async () => {
        const alice = await createLoggedInUser();
        const id = await createCategory(alice.userId, "Work");

        const badId = await request(app)
            .put("/api/categories/not-a-uuid")
            .set("Cookie", alice.cookie)
            .send({ name: "X" });
        const badBody = await request(app)
            .put(`/api/categories/${id}`)
            .set("Cookie", alice.cookie)
            .send({ name: "" });

        expect(badId.status).toBe(400);
        expect(badBody.status).toBe(400);
    });
});

describe("DELETE /api/categories/:id", () => {
    it("requires a session", async () => {
        const res = await request(app).delete(
            "/api/categories/00000000-0000-0000-0000-000000000000",
        );

        expect(res.status).toBe(401);
    });

    it("deletes the category but keeps its tasks, uncategorized", async () => {
        const alice = await createLoggedInUser();
        const id = await createCategory(alice.userId, "Chemistry");
        const task = await createTask(alice.cookie, taskBody({ categoryId: id }));

        const res = await request(app).delete(`/api/categories/${id}`).set("Cookie", alice.cookie);

        expect(res.status).toBe(204);
        const list = await request(app).get("/api/categories").set("Cookie", alice.cookie);
        expect(categoriesResponse.parse(list.body).categories).toEqual([]);
        const tasks = await request(app).get("/api/tasks").set("Cookie", alice.cookie);
        const kept = tasksResponse.parse(tasks.body).tasks.find((t) => t.id === task.id);
        expect(kept?.categoryId).toBeNull();
        expect(kept?.categoryName).toBeNull();
    });

    it("does not touch other users' tasks that use their own category of that name", async () => {
        const alice = await createLoggedInUser();
        const bob = await createLoggedInUser();
        const aliceCat = await createCategory(alice.userId, "Chemistry");
        const bobCat = await createCategory(bob.userId, "Chemistry");
        await createTask(bob.cookie, taskBody({ categoryId: bobCat }));

        await request(app).delete(`/api/categories/${aliceCat}`).set("Cookie", alice.cookie);

        const tasks = await request(app).get("/api/tasks").set("Cookie", bob.cookie);
        expect(tasksResponse.parse(tasks.body).tasks[0]?.categoryId).toBe(bobCat);
    });

    it("returns 404 for another user's category and for one already deleted", async () => {
        const alice = await createLoggedInUser();
        const bob = await createLoggedInUser();
        const bobCat = await createCategory(bob.userId, "Bob only");
        const mine = await createCategory(alice.userId, "Mine");

        const other = await request(app)
            .delete(`/api/categories/${bobCat}`)
            .set("Cookie", alice.cookie);
        await request(app).delete(`/api/categories/${mine}`).set("Cookie", alice.cookie);
        const again = await request(app)
            .delete(`/api/categories/${mine}`)
            .set("Cookie", alice.cookie);

        expect(other.status).toBe(404);
        expect(again.status).toBe(404);
        const list = await request(app).get("/api/categories").set("Cookie", bob.cookie);
        expect(categoriesResponse.parse(list.body).categories).toHaveLength(1);
    });
});
