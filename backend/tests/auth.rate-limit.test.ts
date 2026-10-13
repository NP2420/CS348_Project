import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import { csrfHeaders, uniqueEmail } from "./helpers/users.js";

// Regression test
// `trust proxy` misconfigured to trust a hop that doesn't exist, 
// a client could spoof X-Forwarded-For to get a fresh IP-keyed 
// rate-limit bucket on every request, defeating the login limiter entirely.
describe("login rate limiting", () => {
    it("keeps decrementing the same bucket even when X-Forwarded-For is spoofed", async () => {
        const email = uniqueEmail();
        const credentials = { email, password: "wrong-password-whatever" };
        const headers = await csrfHeaders();

        const first = await request(app).post("/api/auth/login").set(headers).send(credentials);
        const firstRemaining = Number(first.headers.ratelimit?.match(/remaining=(\d+)/)?.[1]);

        const second = await request(app)
            .post("/api/auth/login")
            .set(headers)
            .set("X-Forwarded-For", "203.0.113.1")
            .send(credentials);
        const secondRemaining = Number(second.headers.ratelimit?.match(/remaining=(\d+)/)?.[1]);

        const third = await request(app)
            .post("/api/auth/login")
            .set(headers)
            .set("X-Forwarded-For", "203.0.113.2")
            .send(credentials);
        const thirdRemaining = Number(third.headers.ratelimit?.match(/remaining=(\d+)/)?.[1]);

        expect(Number.isNaN(firstRemaining)).toBe(false);
        expect(secondRemaining).toBe(firstRemaining - 1);
        expect(thirdRemaining).toBe(firstRemaining - 2);
    });
});
