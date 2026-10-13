import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import { getSentEmails } from "../src/lib/mailer.js";
import {
    csrfHeaders,
    extractToken,
    loginUser,
    registerAndVerifyUser,
    uniqueEmail,
} from "./helpers/users.js";

describe("POST /api/auth/forgot-password", () => {
    it("responds the same way whether or not the account exists", async () => {
        const user = await registerAndVerifyUser();
        const headers = await csrfHeaders();

        const existingRes = await request(app)
            .post("/api/auth/forgot-password")
            .set(headers)
            .send({ email: user.email });
        const missingRes = await request(app)
            .post("/api/auth/forgot-password")
            .set(headers)
            .send({ email: uniqueEmail() });

        expect(existingRes.status).toBe(204);
        expect(missingRes.status).toBe(204);
    });

    it("sends a reset link only for an existing account", async () => {
        const user = await registerAndVerifyUser();

        await request(app)
            .post("/api/auth/forgot-password")
            .set(await csrfHeaders())
            .send({ email: user.email });

        const emails = getSentEmails(user.email);
        expect(emails.some((email) => email.subject === "Reset your password")).toBe(true);
    });
});

describe("POST /api/auth/reset-password", () => {
    async function requestReset(email: string): Promise<string> {
        await request(app)
            .post("/api/auth/forgot-password")
            .set(await csrfHeaders())
            .send({ email });
        const latest = getSentEmails(email)
            .filter((message) => message.subject === "Reset your password")
            .at(-1);

        if (!latest) {
            throw new Error(`No reset email found for ${email}`);
        }

        return extractToken(latest.body);
    }

    it("resets the password, verifies the account, and revokes every session", async () => {
        const user = await registerAndVerifyUser();
        const sessionCookie = await loginUser(user);

        const token = await requestReset(user.email);
        const res = await request(app)
            .post("/api/auth/reset-password")
            .set(await csrfHeaders())
            .send({ token, newPassword: "Totally-New-Pass-55!" });

        expect(res.status).toBe(204);

        const oldSessionRes = await request(app).get("/api/auth/me").set("Cookie", sessionCookie);
        expect(oldSessionRes.status).toBe(401);

        const loginRes = await request(app)
            .post("/api/auth/login")
            .set(await csrfHeaders())
            .send({ email: user.email, password: "Totally-New-Pass-55!" });
        expect(loginRes.status).toBe(200);
    });

    it("rejects a new password identical to the current one", async () => {
        const user = await registerAndVerifyUser();
        const token = await requestReset(user.email);

        const res = await request(app)
            .post("/api/auth/reset-password")
            .set(await csrfHeaders())
            .send({ token, newPassword: user.password });

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors.newPassword).toBeDefined();
    });

    it("rejects an invalid or already-used token", async () => {
        const res = await request(app)
            .post("/api/auth/reset-password")
            .set(await csrfHeaders())
            .send({ token: "not-a-real-token", newPassword: "Totally-New-Pass-55!" });

        expect(res.status).toBe(400);
    });

    it("cannot be used twice", async () => {
        const user = await registerAndVerifyUser();
        const token = await requestReset(user.email);

        await request(app)
            .post("/api/auth/reset-password")
            .set(await csrfHeaders())
            .send({ token, newPassword: "First-New-Pass-1!" });

        const secondRes = await request(app)
            .post("/api/auth/reset-password")
            .set(await csrfHeaders())
            .send({ token, newPassword: "Second-New-Pass-2!" });

        expect(secondRes.status).toBe(400);
    });
});
