import { test, expect } from "@playwright/test";

import { LOGGED_OUT_STATE, STORAGE } from "../helpers/constants";

/**
 * Billing / Stripe. Stripe creds are blank in .env.local, so these assert the
 * built-in graceful-degradation behavior the earlier phases shipped: checkout
 * degrades to `?checkout=unconfigured`, the portal button surfaces an
 * "unconfigured" notice, and the webhook rejects unsigned/invalid requests with
 * 4xx (never 500). The flows are wired to work the moment real keys land.
 */

test.describe("billing (authenticated)", () => {
  test.use({ storageState: STORAGE.user });

  test("checkout degrades gracefully when Stripe is unconfigured", async ({ page }) => {
    await page.goto("/dashboard/billing");
    await expect(page.getByRole("heading", { name: "Billing & plans" })).toBeVisible();
    // With blank creds the page explains billing isn't live yet.
    await expect(page.getByText("Billing runs on Stripe")).toBeVisible();

    await page.getByRole("button", { name: "Upgrade to Pro" }).click();
    await page.waitForURL("**/dashboard/billing?checkout=unconfigured");
    await expect(page.getByText(/Billing isn.t configured yet/)).toBeVisible();
  });

  test("the Customer Portal button reports it is unconfigured", async ({ page }) => {
    await page.goto("/dashboard/billing");
    await page.getByRole("button", { name: "Manage billing" }).click();
    await expect(
      page.getByText(/Billing isn.t configured yet\. Add your Stripe keys/),
    ).toBeVisible();
  });
});

test.describe("stripe webhook", () => {
  test("rejects a request with no signature (400, not 500)", async ({ request }) => {
    const res = await request.post("/api/webhooks/stripe", {
      data: JSON.stringify({ id: "evt_test", type: "ping" }),
      headers: { "content-type": "application/json" },
    });
    expect(res.status()).toBe(400);
  });

  test("rejects GET with 405", async ({ request }) => {
    const res = await request.get("/api/webhooks/stripe");
    expect(res.status()).toBe(405);
  });
});

test.describe("pricing checkout (signed-out)", () => {
  test.use({ storageState: LOGGED_OUT_STATE });

  test("a paid plan CTA sends a logged-out visitor to sign-up with a callback", async ({
    page,
  }) => {
    await page.goto("/pricing");
    await page.getByRole("button", { name: "Upgrade to Pro" }).click();
    await page.waitForURL("**/sign-up**");
    expect(page.url()).toContain("callbackUrl");
    expect(decodeURIComponent(page.url())).toContain("plan=PRO");
  });
});
