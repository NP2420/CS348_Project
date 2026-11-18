import { createHash } from "node:crypto";

import argon2 from "argon2";
import { TERMS_VERSION } from "shared";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";

import { pool } from "../src/db/pool.js";
import { sentEmails } from "../src/lib/mail-transports.js";
import { deleteAbandonedSignups } from "../src/modules/auth/users.repository.js";
import { app } from "./helpers/app.js";
import { uniqueEmail } from "./helpers/users.js";

const PASSWORD = "Sup3rSecurePass!23";
const NEW_PASSWORD = "Another-Long-Passphrase-7";

function register(email: string, name = "Avery Example") {
    return request(app).post("/api/auth/register").send({ name, email, acceptTerms: true });
}

function completeSignup(token: string, password = PASSWORD) {
    return request(app).post("/api/auth/complete-signup").send({ token, password });
}

function forgotPassword(email: string) {
    return request(app).post("/api/auth/forgot-password").send({ email });
}

function resetPassword(token: string, password = NEW_PASSWORD) {
    return request(app).post("/api/auth/reset-password").send({ token, password });
}

function sessionCookie(response: request.Response): string {
    const cookie = (response.headers["set-cookie"] as unknown as string[] | undefined)?.[0];

    if (cookie === undefined) {
        throw new Error("No session cookie in the response");
    }

    return cookie.split(";")[0] ?? "";
}

function login(email: string, password = PASSWORD) {
    return request(app).post("/api/auth/login").send({ email, password });
}

function emailsTo(address: string) {
    return sentEmails().filter((message) => message.to === address);
}

// The token from the link in the latest email to this address.
function latestToken(address: string): string {
    const text = emailsTo(address).at(-1)?.text ?? "";
    const token = /[?&]token=([\w-]+)/.exec(text)?.[1];

    if (token === undefined) {
        throw new Error(`No link token in the latest email to ${address}`);
    }

    return token;
}

async function signUpAndFinish(email: string): Promise<void> {
    expect((await register(email)).status).toBe(204);
    expect((await completeSignup(latestToken(email))).status).toBe(200);
}

async function accountRow(email: string) {
    const { rows } = await pool.query<{
        display_name: string;
        password_hash: string | null;
        email_verified_at: Date | null;
        terms_version: string | null;
        terms_accepted_at: Date | null;
    }>(
        `
        SELECT display_name, password_hash, email_verified_at, terms_version, terms_accepted_at
        FROM users
        WHERE email = $1
        `,
        [email],
    );

    return rows[0];
}

async function backdateSignup(email: string, { expireLinks }: { expireLinks: boolean }) {
    await pool.query("UPDATE users SET created_at = now() - interval '8 days' WHERE email = $1", [
        email,
    ]);

    if (expireLinks) {
        await pool.query(
            `UPDATE auth_tokens
             SET created_at = now() - interval '2 days', expires_at = now() - interval '1 day'
             WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
            [email],
        );
    }
}

describe("sign-up", () => {
    it("creates an account with no password yet and emails a link to finish", async () => {
        const email = uniqueEmail();

        expect((await register(email)).status).toBe(204);
        expect(await accountRow(email)).toMatchObject({
            password_hash: null,
            email_verified_at: null,
            terms_version: TERMS_VERSION,
            terms_accepted_at: expect.any(Date),
        });

        const [message] = emailsTo(email);
        expect(message?.subject).toMatch(/finish creating/i);
        expect(message?.text).toContain("/complete-signup?token=");
    });

    it("answers the same for a registered email, and tells the owner by email instead", async () => {
        const email = uniqueEmail();
        await signUpAndFinish(email);

        const again = await register(email, "Someone Else");

        expect(again.status).toBe(204);
        expect(again.body).toEqual({});
        expect(emailsTo(email).at(-1)?.subject).toMatch(/already have/i);
        expect((await accountRow(email))?.display_name).toBe("Avery Example");
    });

    it("sends a new link for an unfinished sign-up and retires the old one", async () => {
        const email = uniqueEmail();
        await register(email);
        const firstToken = latestToken(email);

        await register(email, "Avery Corrected");
        const secondToken = latestToken(email);

        expect(secondToken).not.toBe(firstToken);
        expect((await completeSignup(firstToken)).status).toBe(400);
        expect((await completeSignup(secondToken)).status).toBe(200);
        expect((await accountRow(email))?.display_name).toBe("Avery Corrected");
    });

    it("refuses to start an account unless the Terms are accepted", async () => {
        const email = uniqueEmail();

        for (const acceptTerms of [undefined, false, "true"]) {
            const response = await request(app)
                .post("/api/auth/register")
                .send({ name: "Avery Example", email, acceptTerms });

            expect(response.status).toBe(400);
        }

        expect(await accountRow(email)).toBeUndefined();
        expect(emailsTo(email)).toHaveLength(0);
    });

    it("records the acceptance again when an unfinished sign-up is repeated", async () => {
        const email = uniqueEmail();
        await register(email);
        await pool.query(
            `
            UPDATE users
            SET terms_version = 'old', terms_accepted_at = now() - interval '1 day'
            WHERE email = $1
            `,
            [email],
        );

        await register(email);

        const row = await accountRow(email);
        expect(row?.terms_version).toBe(TERMS_VERSION);
        expect(row?.terms_accepted_at?.getTime()).toBeGreaterThan(Date.now() - 60_000);
    });
});

describe("finishing sign-up", () => {
    it("sets the password, verifies the email and signs the user in", async () => {
        const email = uniqueEmail();
        await register(email);

        const response = await completeSignup(latestToken(email));

        expect(response.status).toBe(200);
        expect(response.body.user.email).toBe(email);
        const cookie = (response.headers["set-cookie"] as unknown as string[])[0]?.split(";")[0];
        const me = await request(app)
            .get("/api/auth/me")
            .set("Cookie", cookie ?? "");
        expect(me.status).toBe(200);
        expect((await accountRow(email))?.email_verified_at).toBeInstanceOf(Date);
        expect((await login(email)).status).toBe(200);
    });

    it("can't be signed in to before it's finished, whatever password is tried", async () => {
        const email = uniqueEmail();
        await register(email);

        const response = await login(email);

        // The same answer as for an unknown email or a wrong password.
        expect(response.status).toBe(401);
        expect(response.body.error.message).toBe("Invalid email or password");
    });

    it("accepts each link once", async () => {
        const email = uniqueEmail();
        await register(email);
        const token = latestToken(email);

        expect((await completeSignup(token)).status).toBe(200);
        const reused = await completeSignup(token, "Another-Long-Passphrase");
        expect(reused.status).toBe(400);
        expect(reused.body.error.code).toBe("INVALID_LINK");
        expect((await login(email)).status).toBe(200);
    });

    it("keeps the link usable when the password is rejected", async () => {
        const email = uniqueEmail();
        await register(email, "Jordan Example");
        const token = latestToken(email);

        const rejected = await completeSignup(token, "jordan example is my password");
        expect(rejected.status).toBe(400);
        expect(rejected.body.error.details.fieldErrors.password).toContain(
            "Password cannot contain your name",
        );

        expect((await completeSignup(token)).status).toBe(200);
    });

    it("rejects expired and made-up links", async () => {
        const email = uniqueEmail();
        await register(email);
        const token = latestToken(email);
        await backdateSignup(email, { expireLinks: true });

        expect((await completeSignup(token)).status).toBe(400);
        expect((await completeSignup("not-a-real-token")).status).toBe(400);
    });
});

describe("resending the sign-up link", () => {
    it("sends a fresh link and retires the old one", async () => {
        const email = uniqueEmail();
        await register(email);
        const oldToken = latestToken(email);

        const resend = await request(app).post("/api/auth/resend-signup-link").send({ email });
        expect(resend.status).toBe(204);
        const newToken = latestToken(email);

        expect(newToken).not.toBe(oldToken);
        expect((await completeSignup(oldToken)).status).toBe(400);
        expect((await completeSignup(newToken)).status).toBe(200);
    });

    it("answers the same for unknown and finished accounts, without emailing", async () => {
        const finished = uniqueEmail();
        await signUpAndFinish(finished);
        const sentBefore = sentEmails().length;

        for (const email of [finished, uniqueEmail("nobody")]) {
            const response = await request(app)
                .post("/api/auth/resend-signup-link")
                .send({ email });
            expect(response.status).toBe(204);
        }

        expect(sentEmails()).toHaveLength(sentBefore);
    });

    it("limits how many emails one address can trigger, counting sign-ups and resends together", async () => {
        const email = uniqueEmail();
        const resend = (address: string) =>
            request(app).post("/api/auth/resend-signup-link").send({ email: address });
        const statuses: number[] = [];

        for (const attempt of [register, resend, register, resend, register]) {
            statuses.push((await attempt(email)).status);
        }

        expect(statuses).toEqual([204, 204, 204, 429, 429]);
        expect(emailsTo(email)).toHaveLength(3);
    });
});

describe("abandoned sign-ups", () => {
    it("are deleted after a week, unless their latest link is still valid", async () => {
        const abandoned = uniqueEmail("abandoned");
        const resentRecently = uniqueEmail("resent");
        const recent = uniqueEmail("recent");
        const finished = uniqueEmail("finished");

        for (const email of [abandoned, resentRecently, recent]) {
            await register(email);
        }
        await signUpAndFinish(finished);
        await backdateSignup(abandoned, { expireLinks: true });
        await backdateSignup(resentRecently, { expireLinks: false });
        await backdateSignup(finished, { expireLinks: true });

        expect(await deleteAbandonedSignups()).toBe(1);
        expect(await accountRow(abandoned)).toBeUndefined();
        for (const email of [resentRecently, recent, finished]) {
            expect(await accountRow(email)).toBeDefined();
        }
    });
});

describe("password reset", () => {
    it("emails a link to reset the password of a finished account", async () => {
        const email = uniqueEmail();
        await signUpAndFinish(email);

        expect((await forgotPassword(email)).status).toBe(204);

        const message = emailsTo(email).at(-1);
        expect(message?.subject).toMatch(/reset your/i);
        expect(message?.text).toContain("/reset-password?token=");
    });

    it("answers the same for an unknown email, without emailing", async () => {
        const email = uniqueEmail();

        const response = await forgotPassword(email);

        expect(response.status).toBe(204);
        expect(response.body).toEqual({});
        expect(emailsTo(email)).toHaveLength(0);
    });

    it("sends a sign-up link instead when sign-up was never finished", async () => {
        const email = uniqueEmail();
        await register(email);

        await forgotPassword(email);

        expect(emailsTo(email).at(-1)?.text).toContain("/complete-signup?token=");
        expect((await completeSignup(latestToken(email))).status).toBe(200);
    });

    it("sets the new password, signs in, and signs out every other session", async () => {
        const email = uniqueEmail();
        await signUpAndFinish(email);
        const oldSession = sessionCookie(await login(email));
        await forgotPassword(email);

        const response = await resetPassword(latestToken(email));

        expect(response.status).toBe(200);
        expect(response.body.user.email).toBe(email);
        const newSession = sessionCookie(response);
        expect((await request(app).get("/api/auth/me").set("Cookie", newSession)).status).toBe(200);
        expect((await request(app).get("/api/auth/me").set("Cookie", oldSession)).status).toBe(401);
        expect((await login(email)).status).toBe(401);
        expect((await login(email, NEW_PASSWORD)).status).toBe(200);
        expect(emailsTo(email).at(-1)?.subject).toMatch(/password was changed/i);
    });

    it("accepts each link once, and keeps it when the password is rejected", async () => {
        const email = uniqueEmail();
        await register(email, "Jordan Example");
        await completeSignup(latestToken(email));
        await forgotPassword(email);
        const token = latestToken(email);

        expect((await resetPassword(token, "jordan example forgot again")).status).toBe(400);
        expect((await resetPassword(token)).status).toBe(200);

        const reused = await resetPassword(token, "Yet-Another-Passphrase-8");
        expect(reused.status).toBe(400);
        expect(reused.body.error.code).toBe("INVALID_LINK");
    });

    it("rejects expired links, made-up links and sign-up links", async () => {
        const email = uniqueEmail();
        await register(email);
        const signupToken = latestToken(email);
        expect((await resetPassword(signupToken)).body.error?.code).toBe("INVALID_LINK");

        await completeSignup(signupToken);
        await forgotPassword(email);
        const resetToken = latestToken(email);
        await pool.query(
            `UPDATE auth_tokens
             SET created_at = now() - interval '2 hours', expires_at = now() - interval '1 hour'
             WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
            [email],
        );

        for (const token of [resetToken, "made-up-token"]) {
            const response = await resetPassword(token);
            expect(response.status).toBe(400);
            expect(response.body.error.code).toBe("INVALID_LINK");
        }
    });

    it("limits reset emails on their own counter, separate from sign-up emails", async () => {
        const email = uniqueEmail();
        await signUpAndFinish(email);
        await register(email);
        await register(email);

        const statuses: number[] = [];
        for (let attempt = 0; attempt < 4; attempt += 1) {
            statuses.push((await forgotPassword(email)).status);
        }

        expect(statuses).toEqual([204, 204, 204, 429]);
    });
});

// Makes the stubbed Pwned Passwords API list this password as breached.
function pretendBreached(password: string) {
    const suffix = createHash("sha1").update(password).digest("hex").toUpperCase().slice(5);
    vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.resolve(new Response(`${suffix}:12345\r\n`))),
    );
}

describe("breached passwords", () => {
    it("are refused when finishing sign-up, without using up the link", async () => {
        const email = uniqueEmail();
        await register(email);
        const token = latestToken(email);
        pretendBreached(PASSWORD);

        const rejected = await completeSignup(token);

        expect(rejected.status).toBe(400);
        expect(rejected.body.error.details.fieldErrors.password[0]).toMatch(/data breach/);
        expect((await completeSignup(token, NEW_PASSWORD)).status).toBe(200);
    });

    it("are refused when resetting a password", async () => {
        const email = uniqueEmail();
        await signUpAndFinish(email);
        await forgotPassword(email);
        pretendBreached(NEW_PASSWORD);

        const response = await resetPassword(latestToken(email));

        expect(response.status).toBe(400);
        expect(response.body.error.details.fieldErrors.password[0]).toMatch(/data breach/);
    });

    it("don't block anyone when the check can't be reached", async () => {
        const email = uniqueEmail();
        await register(email);
        vi.stubGlobal(
            "fetch",
            vi.fn(() => Promise.reject(new Error("network down"))),
        );

        expect((await completeSignup(latestToken(email))).status).toBe(200);
    });
});

describe("account rules in the database", () => {
    it("refuses a verified account without a password", async () => {
        await expect(
            pool.query(
                "INSERT INTO users (display_name, email, email_verified_at) VALUES ('X', $1, now())",
                [uniqueEmail()],
            ),
        ).rejects.toThrow(/users_password_iff_verified/);
    });

    it("still lets accounts from before this change sign in", async () => {
        const email = uniqueEmail();
        await pool.query(
            `INSERT INTO users (display_name, email, password_hash, email_verified_at)
             VALUES ('Legacy User', $1, $2, now())`,
            [email, await argon2.hash(PASSWORD)],
        );

        expect((await login(email)).status).toBe(200);
    });
});
