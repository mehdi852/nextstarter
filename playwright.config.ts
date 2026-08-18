import { loadEnvConfig } from "@next/env";
import { defineConfig, devices } from "@playwright/test";

import { BASE_URL, PORT } from "./tests/helpers/constants";

// Load .env.local into process.env during config evaluation — before the global
// setup/teardown (DB seeding) and the auto-started dev server run — so they all
// see DATABASE_URL / DIRECT_URL / AUTH_SECRET, etc.
loadEnvConfig(process.cwd(), true);

const isCI = !!process.env.CI;

/**
 * Playwright E2E configuration (Phase 17).
 *
 * - `webServer` auto-starts the Next.js dev server on a dedicated port and stops
 *   it when the run ends, so nothing is left running.
 * - A `setup` project authenticates the seeded users once and saves storage
 *   state; feature specs reuse it via `test.use({ storageState })`.
 * - `workers: 1` + `fullyParallel: false` — the specs share one live (seeded)
 *   database and some mutate it, so they run serially and deterministically.
 * - Dummy Google OAuth creds are injected only into the test server so the
 *   "Continue with Google" button renders and its presence can be asserted
 *   (real creds are blank in .env.local).
 */
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: isCI
    ? [["github"], ["html", { open: "never" }], ["list"]]
    : [["list"], ["html", { open: "never" }]],
  globalSetup: "./tests/global-setup.ts",
  globalTeardown: "./tests/global-teardown.ts",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    navigationTimeout: 45_000,
    actionTimeout: 20_000,
    // Default client IP for non-rate-limited flows (specs that trip a limiter
    // override this with their own distinct IP).
    extraHTTPHeaders: { "x-forwarded-for": "10.100.9.9" },
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      dependencies: ["setup"],
      testMatch: /e2e[\\/].*\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !isCI,
    timeout: 180_000,
    stdout: "pipe",
    stderr: "pipe",
    env: {
      NEXT_PUBLIC_APP_URL: BASE_URL,
      AUTH_URL: BASE_URL,
      // Enable the Google button on the test server (creds are dummy — never
      // clicked). isGoogleAuthEnabled just needs both vars non-empty.
      AUTH_GOOGLE_ID: "e2e-google-client-id.apps.googleusercontent.com",
      AUTH_GOOGLE_SECRET: "e2e-google-client-secret",
      // Never advertise the test server to search engines.
      SITE_INDEXABLE: "false",
    },
  },
});
