import request from "supertest";
import { categoriesResponse } from "shared";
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
