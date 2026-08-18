import { test, expect, type Browser, type Page } from "@playwright/test";

import { STORAGE, TEST_USERS } from "../helpers/constants";
import { getOrgSlugByName, getPendingInvitationToken } from "../helpers/db";

/**
 * Full team lifecycle across two actors (an owner and an invited member):
 * create org → invite → accept → role change → member leaves → owner deletes.
 * Uses two browser contexts with the respective saved sessions.
 *
 * This is the longest test and touches several routes that the dev server
 * compiles on first hit, so it is allowed a couple of retries. It is retry-safe:
 * the org name/slug are unique per attempt and cleanup is namespace-scoped.
 */
test.describe.configure({ retries: 2 });

async function contextPage(browser: Browser, storageState: string): Promise<Page> {
  const context = await browser.newContext({ storageState });
  return context.newPage();
}

test("organization create, invite, accept, role change, leave and delete", async ({
  browser,
}) => {
  test.setTimeout(150_000);

  const orgName = `E2E Lifecycle Org ${Date.now()}`;
  const memberEmail = TEST_USERS.user2.email;
  const memberName = TEST_USERS.user2.name;

  const ownerPage = await contextPage(browser, STORAGE.user);
  const memberPage = await contextPage(browser, STORAGE.user2);

  try {
    // 1) Owner creates the organization.
    await ownerPage.goto("/dashboard/organizations/new");
    await ownerPage.fill('input[name="name"]', orgName);
    await ownerPage.getByRole("button", { name: "Create organization" }).click();
    await ownerPage.waitForURL(/\/dashboard\/organizations\/(?!new)[^/]+$/);
    await expect(ownerPage.getByRole("heading", { name: orgName })).toBeVisible();
    const urlSlug = new URL(ownerPage.url()).pathname.split("/").pop()!;
    // Use the authoritative slug from the DB (avoids any URL-vs-canonical drift).
    const slug = await getOrgSlugByName(orgName);
    console.log(`[org-test] urlSlug=${urlSlug} dbSlug=${slug}`);

    // 2) Owner invites the member.
    await ownerPage.goto(`/dashboard/organizations/${slug}/members`);
    await expect(ownerPage.locator('input[name="email"]')).toBeVisible({
      timeout: 30_000,
    });
    await ownerPage.fill('input[name="email"]', memberEmail);
    await ownerPage.selectOption('select[name="role"]', "MEMBER");
    await ownerPage.getByRole("button", { name: "Send invite" }).click();
    // The invite now shows in the pending list.
    await expect(ownerPage.getByText(memberEmail).first()).toBeVisible();

    // 3) Member accepts via the invitation link (token read from the DB, since
    //    Resend is unconfigured so the email is only console-logged).
    const token = await getPendingInvitationToken(slug, memberEmail);
    await memberPage.goto(`/invitations/${token}`);
    await memberPage.getByRole("button", { name: "Accept invitation" }).click();
    await memberPage.waitForURL(`**/dashboard/organizations/${slug}`);
    await expect(memberPage.getByRole("heading", { name: orgName })).toBeVisible();

    // 4) Owner promotes the member to admin.
    await ownerPage.goto(`/dashboard/organizations/${slug}/members`);
    await expect(ownerPage.getByText(memberName).first()).toBeVisible({
      timeout: 30_000,
    });
    await ownerPage.getByRole("button", { name: `Manage ${memberName}` }).click();
    await ownerPage.getByRole("menuitem", { name: "Make admin" }).click();
    await expect(ownerPage.getByText("Member role updated.")).toBeVisible();

    // 5) Member leaves the organization.
    await memberPage.goto(`/dashboard/organizations/${slug}/settings`);
    await expect(
      memberPage.getByRole("button", { name: "Leave", exact: true }),
    ).toBeVisible({ timeout: 30_000 });
    await memberPage.getByRole("button", { name: "Leave", exact: true }).click();
    await memberPage
      .getByRole("dialog")
      .getByRole("button", { name: "Leave organization" })
      .click();
    await memberPage.waitForURL("**/dashboard/organizations");

    // 6) Owner deletes the organization (type-to-confirm the slug).
    await ownerPage.goto(`/dashboard/organizations/${slug}/settings`);
    await expect(
      ownerPage.getByRole("button", { name: "Delete", exact: true }),
    ).toBeVisible({ timeout: 30_000 });
    await ownerPage.getByRole("button", { name: "Delete", exact: true }).click();
    const deleteDialog = ownerPage.getByRole("dialog");
    await deleteDialog.locator('input[name="confirmation"]').fill(slug);
    await deleteDialog.getByRole("button", { name: "Delete organization" }).click();
    await ownerPage.waitForURL("**/dashboard/organizations");
    await expect(ownerPage.getByText(orgName)).toHaveCount(0);
  } finally {
    await ownerPage.context().close();
    await memberPage.context().close();
  }
});
