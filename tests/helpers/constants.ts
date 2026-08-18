import path from "node:path";

/**
 * Shared constants for the Playwright E2E suite (Phase 17).
 *
 * All test data lives in a dedicated namespace so seeding + teardown can target
 * exactly what the suite created and never touch real rows:
 *   - user emails end in `@nextstarter.test` (the reserved `.test` TLD, RFC 2606)
 *   - organization slugs start with `e2e-`
 * The global teardown deletes rows matching those patterns.
 */

/** Dedicated dev-server port for the test run (avoids colliding with :3000). */
export const PORT = Number(process.env.E2E_PORT ?? 3117);
export const BASE_URL = `http://localhost:${PORT}`;

/** Namespace markers used by seed + cleanup (see tests/helpers/db.ts). */
export const TEST_EMAIL_DOMAIN = "nextstarter.test";
export const TEST_EMAIL_LIKE = `%@${TEST_EMAIL_DOMAIN}`;
export const TEST_ORG_SLUG_LIKE = "e2e-%";

/** One password for every seeded account (satisfies the sign-up policy). */
export const TEST_PASSWORD = "Test1234!";

export type TestUserKey = "admin" | "moderator" | "user" | "user2" | "target";

export interface TestUser {
  email: string;
  name: string;
  role: "ADMIN" | "MODERATOR" | "USER";
}

export const TEST_USERS: Record<TestUserKey, TestUser> = {
  admin: { email: `e2e-admin@${TEST_EMAIL_DOMAIN}`, name: "E2E Admin", role: "ADMIN" },
  moderator: { email: `e2e-mod@${TEST_EMAIL_DOMAIN}`, name: "E2E Moderator", role: "MODERATOR" },
  user: { email: `e2e-user@${TEST_EMAIL_DOMAIN}`, name: "E2E User", role: "USER" },
  user2: { email: `e2e-user2@${TEST_EMAIL_DOMAIN}`, name: "E2E Member", role: "USER" },
  target: { email: `e2e-target@${TEST_EMAIL_DOMAIN}`, name: "E2E Target", role: "USER" },
};

/** Seeded content used by the moderation + admin specs. */
export const SEED_POST = {
  title: "E2E Reported Post",
  content: "This is flagged content used by the automated E2E moderation suite.",
};
export const SEED_REPORT = {
  reason: "SPAM" as const,
  details: "Automated E2E report — please resolve.",
};

/** Where the setup project writes authenticated storage-state files. */
const authDir = path.join(process.cwd(), "tests", ".auth");
export const STORAGE: Record<"admin" | "moderator" | "user" | "user2", string> = {
  admin: path.join(authDir, "admin.json"),
  moderator: path.join(authDir, "moderator.json"),
  user: path.join(authDir, "user.json"),
  user2: path.join(authDir, "user2.json"),
};

/**
 * A pre-seeded cookie-consent decision. The app shows a fixed bottom banner
 * until a valid, current-version `cookie_consent` cookie exists; that banner
 * overlays bottom-of-page controls and intercepts clicks. Seeding this cookie
 * into every test context suppresses it. Mirrors `serializeConsent()` /
 * `CONSENT_VERSION` in `src/lib/consent.ts` (bump `v` if that version changes).
 */
export interface TestCookie {
  name: string;
  value: string;
  domain: string;
  path: string;
  expires: number;
  httpOnly: boolean;
  secure: boolean;
  sameSite: "Strict" | "Lax" | "None";
}

export function consentCookie(): TestCookie {
  const payload = { v: 1, analytics: false, marketing: false, t: Date.now() };
  return {
    name: "cookie_consent",
    value: encodeURIComponent(JSON.stringify(payload)),
    domain: "localhost",
    path: "/",
    expires: Math.floor(Date.now() / 1000) + 180 * 24 * 60 * 60,
    httpOnly: false,
    secure: false,
    sameSite: "Lax",
  };
}

/**
 * An explicitly logged-out storage state for public / redirect tests — carries
 * only the consent cookie (no session), so the banner stays hidden.
 */
export const LOGGED_OUT_STATE: { cookies: TestCookie[]; origins: never[] } = {
  cookies: [consentCookie()],
  origins: [],
};

/**
 * Distinct client IPs (sent as `x-forwarded-for`) so rate-limit buckets — which
 * key off the client IP — never collide across the flows that trip them
 * (sign-up / sign-in / contact). The app's limiter reads `x-forwarded-for`.
 */
export const SETUP_IPS: Record<"admin" | "moderator" | "user" | "user2", string> = {
  admin: "10.100.0.1",
  moderator: "10.100.0.2",
  user: "10.100.0.3",
  user2: "10.100.0.4",
};
export const SPEC_IPS = {
  signup: "10.100.1.1",
  signin: "10.100.1.2",
  contact: "10.100.2.1",
} as const;
