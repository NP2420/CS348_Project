import { test, expect } from "@playwright/test";

import { login, registerAndVerify, uniqueEmail } from "./helpers.js";

test("signs up, verifies the account, and logs in", async ({ page }) => {
    const creds = await registerAndVerify(page, { name: "Signup Flow" });

    await page.getByRole("button", { name: "Continue to log in" }).click();
    await page.waitForURL("/login");

    await login(page, creds);

    await expect(page.getByRole("heading", { name: `Welcome, ${creds.name}` })).toBeVisible();
});

test("blocks login before the account is verified", async ({ page }) => {
    const email = uniqueEmail();
    const password = "Sup3rSecurePass!23";

    await page.goto("/register");
    await page.getByLabel("Name").fill("Unverified User");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password").fill(password);
    await page.getByRole("button", { name: "Sign up" }).click();
    await page.getByRole("heading", { name: "Check your email" }).waitFor();

    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();

    await expect(page.getByText("Please verify your email before logging in.")).toBeVisible();
});
