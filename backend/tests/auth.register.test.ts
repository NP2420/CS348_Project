import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import { getSentEmails } from "../src/lib/mailer.js";
import { csrfHeaders, uniqueEmail } from "./helpers/users.js";

describe("POST /api/auth/register", () => {
    it("creates an unverified account and sends a verification email", async () => {
        const email = uniqueEmail();

        const res = await request(app)
            .post("/api/auth/register")
            .set(await csrfHeaders())
            .send({ name: "Alice Anderson", email, password: "Correct-Horse-99!" });

        expect(res.status).toBe(201);
        expect(res.body.user).toMatchObject({ name: "Alice Anderson", email });

        const emails = getSentEmails(email);
        expect(emails).toHaveLength(1);
        expect(emails[0]?.subject).toBe("Verify your email");
        expect(emails[0]?.body).toContain("token=");
    });

    it("rejects a duplicate email with 409", async () => {
        const email = uniqueEmail();

        await request(app)
            .post("/api/auth/register")
            .set(await csrfHeaders())
            .send({ name: "Bob Barker", email, password: "Correct-Horse-99!" });

        const res = await request(app)
            .post("/api/auth/register")
            .set(await csrfHeaders())
            .send({ name: "Bob Imposter", email, password: "Another-Pass-88!" });

        expect(res.status).toBe(409);
    });

    it("rejects a name shorter than 3 characters", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .set(await csrfHeaders())
            .send({ name: "Al", email: uniqueEmail(), password: "Correct-Horse-99!" });

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors.name).toBeDefined();
    });

    it("rejects a password containing the account's name", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .set(await csrfHeaders())
            .send({ name: "Robert", email: uniqueEmail(), password: "Robert12345678!" });

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors.password).toBeDefined();
    });

    it("rejects a password containing the account's name even at the 3-character minimum", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .set(await csrfHeaders())
            .send({ name: "Bob", email: uniqueEmail(), password: "Bob12345678!" });

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors.password).toBeDefined();
    });
});
