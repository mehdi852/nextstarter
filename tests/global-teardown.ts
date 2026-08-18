import { loadEnvConfig } from "@next/env";

import { cleanupTestData } from "./helpers/db";

/**
 * Runs once after the whole suite: delete every row the tests created (scoped to
 * the `@nextstarter.test` / `e2e-` namespace) so the live DB is left untouched.
 */
export default async function globalTeardown(): Promise<void> {
  loadEnvConfig(process.cwd(), true);
  await cleanupTestData();
  console.log("[e2e] Cleaned up test data.");
}
