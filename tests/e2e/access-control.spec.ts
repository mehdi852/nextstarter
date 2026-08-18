import { test, expect } from "@playwright/test";

import { LOGGED_OUT_STATE, STORAGE } from "../helpers/constants";

/**
 * Route protection: unauthenticated redirects (the optimistic proxy) and
 * role gating in the DAL (403 for signed-in-but-under-privileged users).
 */

test.describe("unauthenticated", () => {
  test.use({ storageState: LOGGED_OUT_STATE });

  test("redirects /dashboard to sign-in with a callbackUrl", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForURL("**/sign-in**");
    expect(page.url()).toContain("callbackUrl");
  });

  test("redirects /admin to sign-in", async ({ page }) => {
    await page.goto("/admin");
    await page.waitForURL("**/sign-in**");
  });
});

test.describe("signed-in regular user", () => {
  test.use({ storageState: STORAGE.user });

  test("reaches the dashboard", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
  });

  test("is forbidden (403) from /admin", async ({ page }) => {
    const res = await page.goto("/admin");
    expect(res?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
  });

  test("is forbidden (403) from /moderation", async ({ page }) => {
    const res = await page.goto("/moderation");
    expect(res?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
  });
});

test.describe("role gating", () => {
  test("an admin reaches the admin panel", async ({ browser }) => {
    const context = await browser.newContext({ storageState: STORAGE.admin });
    const page = await context.newPage();
    const res = await page.goto("/admin");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    await context.close();
  });

  test("a moderator reaches the moderation queue", async ({ browser }) => {
    const context = await browser.newContext({ storageState: STORAGE.moderator });
    const page = await context.newPage();
    const res = await page.goto("/moderation");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Report queue" })).toBeVisible();
    await context.close();
  });
});
