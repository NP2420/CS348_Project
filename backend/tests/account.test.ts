import request from "supertest";
import { describe, expect, it } from "vitest";

import { app } from "./helpers/app.js";
import { createLoggedInUser } from "./helpers/users.js";

function updateProfile(cookie: string, body: object) {
    return request(app).patch("/api/auth/me").set("Cookie", cookie).send(body);
}

describe("changing the name", () => {
    it("saves the trimmed name and returns the updated user", async () => {
        const user = await createLoggedInUser("Old Name");

        const response = await updateProfile(user.cookie, { name: "  New Name  " });

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ user: { name: "New Name", email: user.email } });

        const me = await request(app).get("/api/auth/me").set("Cookie", user.cookie);
        expect(me.body).toMatchObject({ user: { name: "New Name" } });
    });

    it("rejects a blank or overlong name", async () => {
        const user = await createLoggedInUser();

        expect((await updateProfile(user.cookie, { name: "   " })).status).toBe(400);
        expect((await updateProfile(user.cookie, { name: "x".repeat(101) })).status).toBe(400);
    });

    it("needs a session", async () => {
        const response = await request(app).patch("/api/auth/me").send({ name: "Someone" });

        expect(response.status).toBe(401);
    });
});
