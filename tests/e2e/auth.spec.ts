import { test, expect } from "@playwright/test";

import {
  LOGGED_OUT_STATE,
  SPEC_IPS,
  STORAGE,
  TEST_EMAIL_DOMAIN,
  TEST_PASSWORD,
  TEST_USERS,
} from "../helpers/constants";

/**
 * Authentication E2E: sign-up, email/password sign-in (valid + invalid),
 * Google-button presence, and sign-out.
 */

test.describe("sign up", () => {
  test.use({
    storageState: LOGGED_OUT_STATE,
    extraHTTPHeaders: { "x-forwarded-for": SPEC_IPS.signup },
  });

  test("creates an account and lands on the dashboard", async ({ page }) => {
    const email = `e2e-signup-${Date.now()}@${TEST_EMAIL_DOMAIN}`;

    await page.goto("/sign-up");
    await page.fill('input[name="name"]', "E2E Signup");
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', TEST_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    await page.waitForURL("**/dashboard**");
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
    // A brand-new account is unverified — the verify-email banner is shown.
    await expect(page.getByText(/verify your email address/i)).toBeVisible();
  });
});

test.describe("sign in", () => {
  test.use({
    storageState: LOGGED_OUT_STATE,
    extraHTTPHeaders: { "x-forwarded-for": SPEC_IPS.signin },
  });

  test("signs in with valid credentials", async ({ page }) => {
    await page.goto("/sign-in");
    await page.fill('input[name="email"]', TEST_USERS.user.email);
    await page.fill('input[name="password"]', TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await page.waitForURL("**/dashboard**");
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
  });

  test("rejects an invalid password", async ({ page }) => {
    await page.goto("/sign-in");
    await page.fill('input[name="email"]', TEST_USERS.user.email);
    await page.fill('input[name="password"]', "definitely-the-wrong-password-1");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(page.getByText("Invalid email or password.")).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("shows the Continue with Google button", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(
      page.getByRole("button", { name: /continue with google/i }),
    ).toBeVisible();
  });
});

test.describe("sign out", () => {
  test.use({ storageState: STORAGE.user });

  test("signs out and protects the dashboard afterwards", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();

    await page.getByRole("button", { name: "Open account menu" }).first().click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();

    // Sign-out redirects to the marketing home.
    await page.waitForURL(/localhost:\d+\/?$/);

    // The session is gone: the dashboard now bounces to sign-in.
    await page.goto("/dashboard");
    await page.waitForURL("**/sign-in**");
  });
});
