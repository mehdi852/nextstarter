import { test, expect } from "@playwright/test";

import {
  LOGGED_OUT_STATE,
  SPEC_IPS,
  STORAGE,
  TEST_EMAIL_DOMAIN,
} from "../helpers/constants";
import { contactMessageExists } from "../helpers/db";

/**
 * Contact form submission → admin inbox. A guest submits the public form; the
 * message then appears in the admin contact inbox. (Resend is unconfigured, so
 * the notification email is console-logged — the persisted ContactMessage is the
 * source of truth, which is exactly what the inbox reads.)
 */

const subject = `E2E Contact ${Date.now()}`;

test.describe("public contact form", () => {
  test.use({
    storageState: LOGGED_OUT_STATE,
    extraHTTPHeaders: { "x-forwarded-for": SPEC_IPS.contact },
  });

  test("a visitor submits a message", async ({ page }) => {
    await page.goto("/contact");
    await page.fill('input[name="name"]', "E2E Contact Tester");
    await page.fill('input[name="email"]', `e2e-contact@${TEST_EMAIL_DOMAIN}`);
    await page.fill('input[name="subject"]', subject);
    await page.fill(
      'textarea[name="message"]',
      "This is an automated end-to-end contact submission with plenty of characters.",
    );
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByRole("heading", { name: "Message sent" })).toBeVisible();
  });
});

test.describe("admin contact inbox", () => {
  test.use({ storageState: STORAGE.admin });

  test("the submitted message reaches the inbox", async ({ page }) => {
    // Persisted synchronously by the action, so it is present by now.
    expect(await contactMessageExists(subject)).toBe(true);

    await page.goto("/admin/contact");
    await expect(page.getByRole("heading", { name: "Contact inbox" })).toBeVisible();

    await page.getByLabel("Search table").fill(subject);
    await page.getByRole("link", { name: subject }).first().click();

    await expect(page.getByRole("heading", { name: subject })).toBeVisible();
  });
});
