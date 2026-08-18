import { test, expect } from "@playwright/test";

import { SEED_POST, STORAGE, TEST_USERS } from "../helpers/constants";
import { countAuditByAction } from "../helpers/db";

/**
 * Admin + moderation, ending in an audit-log check. The describes run top-to-
 * bottom (workers: 1), so the actions are performed before the audit assertions.
 *
 * Acts on the seeded reported post (authored by `target`, reported by `user`).
 */

test.describe("moderation queue", () => {
  test.use({ storageState: STORAGE.moderator });

  test("a moderator hides content and resolves the report", async ({ page }) => {
    await page.goto("/moderation");
    await expect(page.getByRole("heading", { name: "Report queue" })).toBeVisible();

    const card = page.locator("article").filter({ hasText: SEED_POST.title });
    await expect(card).toBeVisible();

    // Hide the reported content.
    await card.getByRole("button", { name: "Hide content" }).click();
    await expect(card.getByRole("button", { name: "Unhide content" })).toBeVisible();

    // Resolve the report — it then leaves the (default) open queue.
    await card.getByRole("button", { name: "Resolve", exact: true }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Resolve report" })
      .click();
    await expect(page.getByText(SEED_POST.title)).toHaveCount(0);
  });
});

test.describe("admin user management", () => {
  test.use({ storageState: STORAGE.admin });

  test("promotes a user to moderator", async ({ page }) => {
    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();

    await page.getByLabel("Search table").fill(TEST_USERS.target.name);
    await page.getByRole("link", { name: TEST_USERS.target.name }).click();

    await expect(
      page.getByRole("heading", { name: TEST_USERS.target.name }),
    ).toBeVisible();

    await page.selectOption("#user-role", "MODERATOR");
    await page.getByRole("button", { name: "Save role" }).click();
    // Wait for the success toast — it fires only after the action (and its audit
    // write) has completed, so the audit row is committed by the time we query.
    await expect(page.getByText("Role changed to MODERATOR.")).toBeVisible();

    expect(await countAuditByAction("user.role.update")).toBeGreaterThan(0);
  });
});

test.describe("audit log", () => {
  test.use({ storageState: STORAGE.admin });

  test("surfaces the recorded moderation and admin actions", async ({ page }) => {
    for (const action of ["post.hide", "report.resolve", "user.role.update"]) {
      await page.goto(`/admin/audit?action=${action}`);
      // Scope to the results table so we match the row's <code> cell, not the
      // same-named <option> in the filter's action <select>.
      await expect(page.getByRole("table").getByText(action).first()).toBeVisible();
    }
  });
});
