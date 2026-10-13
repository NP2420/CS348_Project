import { test, expect } from "@playwright/test";

import { login, registerAndVerify } from "./helpers.js";

// Regression coverage
// Theme failed to re-apply after a logout -> login cycle
test("theme persists across reload and survives a full logout/login cycle", async ({ page }) => {
    const creds = await registerAndVerify(page, { name: "Theme Tester" });
    await login(page, creds);

    await page.goto("/profile");
    await page.getByRole("button", { name: "Dark", exact: true }).click();

    await expect
        .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
        .toBe("dark");

    await page.reload();
    await expect
        .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
        .toBe("dark");

    await page.getByRole("button", { name: "Custom" }).click();
    await page.getByRole("button", { name: "Midnight" }).click();

    const midnight = "#141A18";
    await expect
        .poll(() =>
            page.evaluate(() =>
                getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim(),
            ),
        )
        .toBe(midnight);

    await page.waitForTimeout(500);
    await page.reload();
    await expect
        .poll(() =>
            page.evaluate(() =>
                getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim(),
            ),
        )
        .toBe(midnight);

    // Logging out should clear the custom theme back to the app default
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("/login");
    await expect
        .poll(() =>
            page.evaluate(() =>
                getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim(),
            ),
        )
        .not.toBe(midnight);
    await expect
        .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
        .toBeUndefined();

    await login(page, creds);
    await expect
        .poll(() =>
            page.evaluate(() =>
                getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim(),
            ),
        )
        .toBe(midnight);
});
