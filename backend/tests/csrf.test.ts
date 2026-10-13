import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import { createLoggedInUser, csrfHeaders, registerAndVerifyUser } from "./helpers/users.js";

function findCookie(res: request.Response, name: string): string | undefined {
    const cookies = res.headers["set-cookie"] as unknown as string[] | undefined;

    return cookies?.find((c) => c.startsWith(`${name}=`));
}

describe("CSRF protection", () => {
    it("sets a readable (non-HttpOnly) csrf cookie on a plain GET", async () => {
        const res = await request(app).get("/api/auth/me");
        const csrfCookie = findCookie(res, "csrf");

        expect(csrfCookie).toBeDefined();
        expect(csrfCookie?.toLowerCase()).not.toContain("httponly");
    });

    it("exempts safe (GET) requests from needing the header at all", async () => {
        // 401 (not logged in) rather than 403 proves this reached the real
        // auth check instead of being stopped by CSRF.
        const res = await request(app).get("/api/auth/me");

        expect(res.status).toBe(401);
    });

    it("rejects a mutating request with no CSRF cookie or header at all", async () => {
        const res = await request(app)
            .post("/api/auth/forgot-password")
            .send({ email: "nobody@example.com" });

        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe("CSRF_INVALID");
    });

    it("rejects a mutating request that has the cookie but no header", async () => {
        const headers = await csrfHeaders();

        const res = await request(app)
            .post("/api/auth/forgot-password")
            .set("Cookie", headers.Cookie)
            .send({ email: "nobody@example.com" });

        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe("CSRF_INVALID");
    });

    it("rejects a mutating request where the header doesn't match the cookie", async () => {
        const headers = await csrfHeaders();

        const res = await request(app)
            .post("/api/auth/forgot-password")
            .set("Cookie", headers.Cookie)
            .set("X-CSRF-Token", "a-completely-different-value")
            .send({ email: "nobody@example.com" });

        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe("CSRF_INVALID");
    });

    it("accepts a mutating request where the header matches the cookie", async () => {
        const res = await request(app)
            .post("/api/auth/forgot-password")
            .set(await csrfHeaders())
            .send({ email: "nobody@example.com" });

        expect(res.status).toBe(204);
    });

    it("rotates the token on login", async () => {
        const user = await registerAndVerifyUser();
        const headers = await csrfHeaders();
        const tokenUsedToLogIn = headers["X-CSRF-Token"];

        const loginRes = await request(app).post("/api/auth/login").set(headers).send(user);
        const rotatedCookie = findCookie(loginRes, "csrf");
        const rotatedToken = rotatedCookie?.split(";")[0]?.slice("csrf=".length);

        expect(loginRes.status).toBe(200);
        expect(rotatedToken).toBeDefined();
        expect(rotatedToken).not.toBe(tokenUsedToLogIn);
    });

    it("rotates the token on logout", async () => {
        const { cookie } = await createLoggedInUser();
        const headers = await csrfHeaders(cookie);
        const tokenUsedToLogOut = headers["X-CSRF-Token"];

        const logoutRes = await request(app).post("/api/auth/logout").set(headers);
        const rotatedCookie = findCookie(logoutRes, "csrf");
        const rotatedToken = rotatedCookie?.split(";")[0]?.slice("csrf=".length);

        expect(logoutRes.status).toBe(204);
        expect(rotatedToken).toBeDefined();
        expect(rotatedToken).not.toBe(tokenUsedToLogOut);
    });
});
