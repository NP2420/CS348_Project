import { test, expect, type Page } from "@playwright/test";

import { login, registerAndVerify } from "./helpers.js";

async function attemptLogin(page: Page, creds: { email: string; password: string }) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(creds.email);
    await page.getByLabel("Password").fill(creds.password);
    await page.getByRole("button", { name: "Log in" }).click();
}

test("rejects a mismatched name, then deletes the account on a correct confirmation", async ({
    page,
}) => {
    const creds = await registerAndVerify(page, { name: "Alice Anderson" });
    await login(page, creds);

    await page.goto("/profile");
    await page.getByRole("button", { name: "Manage" }).click();
    await page.getByRole("button", { name: "Delete account" }).click();

    const dialog = page.locator("dialog");
    await dialog.getByLabel("Full name").fill("Wrong Name");
    await dialog.getByLabel("Current password").fill(creds.password);
    await dialog.getByRole("button", { name: "Delete account" }).click();

    await expect(dialog.getByText("That doesn't match your name on file.")).toBeVisible();

    await dialog.getByLabel("Full name").fill(creds.name);
    await dialog.getByRole("button", { name: "Delete account" }).click();

    await page.waitForURL("/login");

    await attemptLogin(page, creds);
    await expect(page.getByText("Invalid email or password")).toBeVisible();
});
