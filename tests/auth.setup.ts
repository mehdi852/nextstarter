import { test as setup, expect } from "@playwright/test";

import {
  consentCookie,
  SETUP_IPS,
  STORAGE,
  TEST_PASSWORD,
  TEST_USERS,
} from "./helpers/constants";

/**
 * Authentication setup project. Signs each seeded user in through the real
 * credentials form and persists the resulting session cookie to a storage-state
 * file. Feature specs then load these files via `test.use({ storageState })`
 * instead of logging in per test — which also keeps sign-in rate limits happy.
 *
 * Each user authenticates in its own context with a distinct `x-forwarded-for`
 * so every sign-in lands in a separate rate-limit bucket.
 */
const KEYS = ["admin", "moderator", "user", "user2"] as const;

// Warm up the dev server first: compile the route and establish the DB
// connection so the very first credential sign-in below doesn't race a cold
// Prisma/pooler connection (which can momentarily read no rows).
setup("warm up the server", async ({ request }) => {
  await expect
    .poll(async () => (await request.get("/api/health")).status(), { timeout: 60_000 })
    .toBe(200);
});

for (const key of KEYS) {
  setup(`authenticate as ${key}`, async ({ browser }) => {
    const user = TEST_USERS[key];
    const context = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": SETUP_IPS[key] },
    });
    // Pre-accept cookie consent so the fixed banner never overlays controls in
    // downstream specs that load this storage state.
    await context.addCookies([consentCookie()]);
    const page = await context.newPage();

    // Retry a couple of times to tolerate a cold-start blip; each attempt shares
    // one per-user rate-limit bucket (well under the limit).
    let signedIn = false;
    for (let attempt = 1; attempt <= 3 && !signedIn; attempt++) {
      await page.goto("/sign-in");
      await page.fill('input[name="email"]', user.email);
      await page.fill('input[name="password"]', TEST_PASSWORD);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      try {
        await page.waitForURL("**/dashboard**", { timeout: 25_000 });
        signedIn = true;
      } catch {
        // Still on the sign-in page — retry.
      }
    }
    expect(signedIn, `sign-in should succeed for ${user.email}`).toBe(true);
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();

    await context.storageState({ path: STORAGE[key] });
    await context.close();
  });
}
