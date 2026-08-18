import { loadEnvConfig } from "@next/env";
import bcrypt from "bcryptjs";

import { seedTestData, withClient } from "./helpers/db";
import { TEST_PASSWORD, TEST_USERS } from "./helpers/constants";

/**
 * Runs once before the whole suite: load .env.local (so DIRECT_URL is available
 * to the DB helper) and seed the test namespace. Pairs with global-teardown.ts.
 */
export default async function globalSetup(): Promise<void> {
  loadEnvConfig(process.cwd(), true);
  const result = await seedTestData();
  const userCount = Object.keys(result.users).length;
  console.log(`[e2e] Seeded ${userCount} test users + 1 reported post.`);

  // Fail fast if seeding didn't take: confirm the admin row is present and its
  // password verifies (mirrors the credentials provider) before any test runs.
  const ok = await withClient(async (client) => {
    const res = await client.query<{ passwordHash: string | null }>(
      `SELECT "passwordHash" FROM users WHERE email = $1 AND status = 'ACTIVE'::"UserStatus"`,
      [TEST_USERS.admin.email],
    );
    const hash = res.rows[0]?.passwordHash;
    return hash ? bcrypt.compare(TEST_PASSWORD, hash) : false;
  });
  if (!ok) {
    throw new Error("[e2e] Seed verification failed: admin user/password not usable.");
  }
}
