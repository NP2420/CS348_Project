import request from "supertest";
import { categoriesResponse, categoryResponse } from "shared";
import { describe, expect, it } from "vitest";

import { app } from "./helpers/app.js";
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
