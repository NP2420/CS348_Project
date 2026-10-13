import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import { createLoggedInUser, csrfHeaders } from "./helpers/users.js";

describe("DELETE /api/auth/me", () => {
    it("rejects a name that doesn't match the account's name on file", async () => {
        const { user, cookie } = await createLoggedInUser({ name: "Alice Anderson" });

        const res = await request(app)
            .delete("/api/auth/me")
            .set(await csrfHeaders(cookie))
            .send({ name: "Wrong Name", currentPassword: user.password });

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors.name).toBeDefined();

        const meRes = await request(app).get("/api/auth/me").set("Cookie", cookie);
        expect(meRes.status).toBe(200);
    });

    it("rejects the wrong current password even with the right name", async () => {
        const { user, cookie } = await createLoggedInUser({ name: "Alice Anderson" });

        const res = await request(app)
            .delete("/api/auth/me")
            .set(await csrfHeaders(cookie))
            .send({ name: user.name, currentPassword: "not-the-real-password" });

        expect(res.status).toBe(400);
    });

    it("deletes the account and revokes the session when both match", async () => {
        const { user, cookie } = await createLoggedInUser({ name: "Alice Anderson" });

        const res = await request(app)
            .delete("/api/auth/me")
            .set(await csrfHeaders(cookie))
            .send({ name: user.name, currentPassword: user.password });

        expect(res.status).toBe(204);

        const meRes = await request(app).get("/api/auth/me").set("Cookie", cookie);
        expect(meRes.status).toBe(401);

        const loginRes = await request(app)
            .post("/api/auth/login")
            .set(await csrfHeaders())
            .send(user);
        expect(loginRes.status).toBe(401);
    });
});
