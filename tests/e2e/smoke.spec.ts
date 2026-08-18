import { test, expect } from "@playwright/test";

import { LOGGED_OUT_STATE } from "../helpers/constants";

/**
 * Smoke run: the health probe and the key public pages render. Fast, no auth —
 * a good CI gate and a warm-up for on-demand dev compilation.
 */
test.describe("smoke", () => {
  test.use({ storageState: LOGGED_OUT_STATE });

  test("health check reports the database is up", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.db).toBe("up");
  });

  test("landing page renders", async ({ page }) => {
    const res = await page.goto("/");
    expect(res?.status()).toBeLessThan(400);
    await expect(page.getByRole("navigation").first()).toBeVisible();
  });

  test("sign-in page renders the credentials form", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
  });

  test("pricing page renders", async ({ page }) => {
    await page.goto("/pricing");
    await expect(
      page.getByRole("heading", { name: /simple, transparent pricing/i }),
    ).toBeVisible();
  });
});
