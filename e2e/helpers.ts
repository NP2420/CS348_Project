import type { APIRequestContext, Page } from "@playwright/test";

const BACKEND_URL = "http://localhost:3003";

let counter = 0;

export function uniqueEmail(prefix = "user"): string {
    counter += 1;

    return `${prefix}-${String(Date.now())}-${String(counter)}@example.com`;
}

export async function getVerificationToken(
    request: APIRequestContext,
    email: string,
    subjectContains: string,
): Promise<string> {
    const url = `${BACKEND_URL}/api/test/last-email?to=${encodeURIComponent(email)}&subject=${encodeURIComponent(subjectContains)}`;
    const res = await request.get(url);

    if (!res.ok()) {
        throw new Error(
            `No email found for ${email} (${subjectContains}): ${String(res.status())}`,
        );
    }

    const body = (await res.json()) as { body: string };
    const match = /token=([^\s&"]+)/.exec(body.body);

    if (!match?.[1]) {
        throw new Error(`No token found in email body: ${body.body}`);
    }

    return match[1];
}

export type TestCredentials = {
    name: string;
    email: string;
    password: string;
};

export async function registerAndVerify(
    page: Page,
    overrides: Partial<TestCredentials> = {},
): Promise<TestCredentials> {
    const creds: TestCredentials = {
        name: overrides.name ?? "Test User",
        email: overrides.email ?? uniqueEmail(),
        password: overrides.password ?? "Sup3rSecurePass!23",
    };

    await page.goto("/register");
    await page.getByLabel("Name").fill(creds.name);
    await page.getByLabel("Email").fill(creds.email);
    await page.getByLabel("Password", { exact: true }).fill(creds.password);
    await page.getByLabel("Confirm password").fill(creds.password);
    await page.getByRole("button", { name: "Sign up" }).click();

    await page.getByRole("heading", { name: "Check your email" }).waitFor();

    const token = await getVerificationToken(page.request, creds.email, "Verify your email");
    await page.goto(`/verify-email?token=${token}`);
    await page.getByText("Your email is verified").waitFor();

    return creds;
}

export async function login(
    page: Page,
    creds: Pick<TestCredentials, "email" | "password">,
): Promise<void> {
    await page.goto("/login");
    await page.getByLabel("Email").fill(creds.email);
    await page.getByLabel("Password").fill(creds.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL("/");
}
