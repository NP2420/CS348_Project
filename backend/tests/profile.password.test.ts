import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import { createLoggedInUser, csrfHeaders, loginUser } from "./helpers/users.js";

describe("PATCH /api/auth/me/password", () => {
    it("changes the password and revokes other sessions, keeping the current one alive", async () => {
        const { user, cookie } = await createLoggedInUser();
        const otherSessionCookie = await loginUser(user);

        const res = await request(app)
            .patch("/api/auth/me/password")
            .set(await csrfHeaders(cookie))
            .send({ currentPassword: user.password, newPassword: "Brand-New-Pass-77!" });

        expect(res.status).toBe(204);

        // The session that made the change stays valid.
        const meRes = await request(app).get("/api/auth/me").set("Cookie", cookie);
        expect(meRes.status).toBe(200);

        // The other, unrelated session was revoked.
        const otherMeRes = await request(app).get("/api/auth/me").set("Cookie", otherSessionCookie);
        expect(otherMeRes.status).toBe(401);

        // The new password actually works.
        const loginRes = await request(app)
            .post("/api/auth/login")
            .set(await csrfHeaders())
            .send({ email: user.email, password: "Brand-New-Pass-77!" });
        expect(loginRes.status).toBe(200);
    });

    it("rejects the wrong current password", async () => {
        const { cookie } = await createLoggedInUser();

        const res = await request(app)
            .patch("/api/auth/me/password")
            .set(await csrfHeaders(cookie))
            .send({ currentPassword: "not-the-real-password", newPassword: "Brand-New-Pass-77!" });

        expect(res.status).toBe(400);
    });

    it("rejects a new password identical to the current one", async () => {
        const { user, cookie } = await createLoggedInUser();

        const res = await request(app)
            .patch("/api/auth/me/password")
            .set(await csrfHeaders(cookie))
            .send({ currentPassword: user.password, newPassword: user.password });

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors.newPassword).toBeDefined();
    });
});
