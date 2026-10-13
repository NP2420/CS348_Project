import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import {
    csrfHeaders,
    loginUser,
    registerAndVerifyUser,
    registerUser,
    uniqueEmail,
} from "./helpers/users.js";

describe("POST /api/auth/login", () => {
    it("logs in with correct credentials and sets a session cookie", async () => {
        const user = await registerAndVerifyUser();

        const res = await request(app)
            .post("/api/auth/login")
            .set(await csrfHeaders())
            .send(user);

        expect(res.status).toBe(200);
        expect(res.body.user.email).toBe(user.email);
        expect(res.headers["set-cookie"]?.[0]).toMatch(/^sid=/);
    });

    it("rejects an unverified account with EMAIL_NOT_VERIFIED", async () => {
        const user = await registerUser();

        const res = await request(app)
            .post("/api/auth/login")
            .set(await csrfHeaders())
            .send(user);

        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe("EMAIL_NOT_VERIFIED");
    });

    it("rejects the wrong password with 401", async () => {
        const user = await registerAndVerifyUser();

        const res = await request(app)
            .post("/api/auth/login")
            .set(await csrfHeaders())
            .send({ email: user.email, password: "totally-wrong-password" });

        expect(res.status).toBe(401);
    });

    it("rejects a nonexistent account with the same 401 (no enumeration)", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .set(await csrfHeaders())
            .send({ email: uniqueEmail(), password: "whatever-password-123" });

        expect(res.status).toBe(401);
    });
});

describe("GET /api/auth/me", () => {
    it("requires authentication", async () => {
        const res = await request(app).get("/api/auth/me");

        expect(res.status).toBe(401);
    });
});

describe("POST /api/auth/logout", () => {
    it("revokes the session so it can no longer be used", async () => {
        const user = await registerAndVerifyUser();
        const cookie = await loginUser(user);

        const logoutRes = await request(app)
            .post("/api/auth/logout")
            .set(await csrfHeaders(cookie));
        expect(logoutRes.status).toBe(204);

        const meRes = await request(app).get("/api/auth/me").set("Cookie", cookie);
        expect(meRes.status).toBe(401);
    });
});
