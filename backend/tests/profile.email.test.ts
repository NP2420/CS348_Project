import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import { getSentEmails } from "../src/lib/mailer.js";
import {
    createLoggedInUser,
    csrfHeaders,
    registerAndVerifyUser,
    uniqueEmail,
} from "./helpers/users.js";

describe("PATCH /api/auth/me/email", () => {
    it("issues a confirmation link to the new address, leaving the current email untouched", async () => {
        const { user, cookie } = await createLoggedInUser();
        const newEmail = uniqueEmail("new");

        const res = await request(app)
            .patch("/api/auth/me/email")
            .set(await csrfHeaders(cookie))
            .send({ newEmail, currentPassword: user.password });

        expect(res.status).toBe(204);

        const meRes = await request(app).get("/api/auth/me").set("Cookie", cookie);
        expect(meRes.body.user.email).toBe(user.email);

        const emails = getSentEmails(newEmail);
        expect(emails.some((email) => email.subject === "Confirm your new email address")).toBe(
            true,
        );
    });

    it("rejects a request to change to the account's own current email", async () => {
        const { user, cookie } = await createLoggedInUser();

        const res = await request(app)
            .patch("/api/auth/me/email")
            .set(await csrfHeaders(cookie))
            .send({ newEmail: user.email, currentPassword: user.password });

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors.newEmail).toBeDefined();
    });

    it("rejects, with 409, an email already registered to a different account, and emails nobody", async () => {
        const { user, cookie } = await createLoggedInUser();
        const otherUser = await registerAndVerifyUser();

        const res = await request(app)
            .patch("/api/auth/me/email")
            .set(await csrfHeaders(cookie))
            .send({ newEmail: otherUser.email, currentPassword: user.password });

        expect(res.status).toBe(409);

        // Confirms no email-change confirmation link was sent to the victim.
        const emailsToOther = getSentEmails(otherUser.email);
        expect(
            emailsToOther.some((email) => email.subject === "Confirm your new email address"),
        ).toBe(false);
    });

    it("rejects the wrong current password", async () => {
        const { cookie } = await createLoggedInUser();

        const res = await request(app)
            .patch("/api/auth/me/email")
            .set(await csrfHeaders(cookie))
            .send({ newEmail: uniqueEmail("new"), currentPassword: "not-the-real-password" });

        expect(res.status).toBe(400);
    });
});
