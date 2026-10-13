import request from "supertest";

import { getSentEmails } from "../../src/lib/mailer.js";
import { app } from "./app.js";

let counter = 0;

export function uniqueEmail(prefix = "user"): string {
    counter += 1;
    return `${prefix}-${String(Date.now())}-${String(counter)}@example.com`;
}

export type TestUser = {
    name: string;
    email: string;
    password: string;
};

export function extractToken(body: string): string {
    const match = /token=([^\s&]+)/.exec(body);

    if (!match?.[1]) {
        throw new Error(`No token found in email body: ${body}`);
    }

    return match[1];
}

let cachedCsrfToken: string | undefined;

// One bootstrapped token is reusable for every request in a test file
async function bootstrapCsrfToken(): Promise<string> {
    if (cachedCsrfToken) {
        return cachedCsrfToken;
    }

    const res = await request(app).get("/api/auth/me");
    const setCookies = res.headers["set-cookie"] as unknown as string[] | undefined;
    const csrfCookie = setCookies?.find((c) => c.startsWith("csrf="));

    if (!csrfCookie) {
        throw new Error("No CSRF cookie returned from bootstrap request");
    }

    cachedCsrfToken = csrfCookie.split(";")[0]?.slice("csrf=".length);

    if (!cachedCsrfToken) {
        throw new Error(`Could not parse CSRF token from cookie: ${csrfCookie}`);
    }

    return cachedCsrfToken;
}

// Headers for a mutating request: a Cookie header (carrying the CSRF cookie,
// and the session cookie too when authenticated) plus the matching
// X-CSRF-Token header
export async function csrfHeaders(
    sessionCookie?: string,
): Promise<{ Cookie: string; "X-CSRF-Token": string }> {
    const token = await bootstrapCsrfToken();
    const sessionPart = sessionCookie ? `${sessionCookie.split(";")[0] ?? sessionCookie}; ` : "";

    return { Cookie: `${sessionPart}csrf=${token}`, "X-CSRF-Token": token };
}

export async function registerUser(overrides: Partial<TestUser> = {}): Promise<TestUser> {
    const user: TestUser = {
        name: overrides.name ?? "Test User",
        email: overrides.email ?? uniqueEmail(),
        password: overrides.password ?? "Sup3rSecurePass!23",
    };

    const res = await request(app)
        .post("/api/auth/register")
        .set(await csrfHeaders())
        .send(user);

    if (res.status !== 201) {
        throw new Error(`Register failed: ${String(res.status)} ${JSON.stringify(res.body)}`);
    }

    return user;
}

export async function verifyUser(email: string): Promise<void> {
    const latest = getSentEmails(email)
        .filter((message) => message.subject === "Verify your email")
        .at(-1);

    if (!latest) {
        throw new Error(`No verification email found for ${email}`);
    }

    const token = extractToken(latest.body);
    const res = await request(app)
        .post("/api/auth/verify-email")
        .set(await csrfHeaders())
        .send({ token });

    if (res.status !== 204) {
        throw new Error(`Verify failed: ${String(res.status)} ${JSON.stringify(res.body)}`);
    }
}

export async function registerAndVerifyUser(overrides: Partial<TestUser> = {}): Promise<TestUser> {
    const user = await registerUser(overrides);
    await verifyUser(user.email);

    return user;
}

export async function loginUser(user: Pick<TestUser, "email" | "password">): Promise<string> {
    const res = await request(app)
        .post("/api/auth/login")
        .set(await csrfHeaders())
        .send(user);

    if (res.status !== 200) {
        throw new Error(`Login failed: ${String(res.status)} ${JSON.stringify(res.body)}`);
    }

    const cookie = res.headers["set-cookie"] as unknown as string[] | undefined;
    const sessionCookie = cookie?.find((c) => c.startsWith("sid="));

    if (!sessionCookie) {
        throw new Error("No session cookie returned from login");
    }

    return sessionCookie;
}

export async function createLoggedInUser(
    overrides: Partial<TestUser> = {},
): Promise<{ user: TestUser; cookie: string }> {
    const user = await registerAndVerifyUser(overrides);
    const cookie = await loginUser(user);

    return { user, cookie };
}
