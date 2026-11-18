import argon2 from "argon2";
import { TERMS_VERSION } from "shared";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { pool } from "../src/db/pool.js";
import { sentEmails } from "../src/lib/mailer.js";
import { deleteAbandonedSignups } from "../src/modules/auth/users.repository.js";
import { app } from "./helpers/app.js";
import { uniqueEmail } from "./helpers/users.js";

const PASSWORD = "Sup3rSecurePass!23";

function register(email: string, name = "Avery Example") {
    return request(app).post("/api/auth/register").send({ name, email, acceptTerms: true });
}

function completeSignup(token: string, password = PASSWORD) {
    return request(app).post("/api/auth/complete-signup").send({ token, password });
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
