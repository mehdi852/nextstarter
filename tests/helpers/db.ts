import { randomUUID } from "node:crypto";

import bcrypt from "bcryptjs";
import { Client } from "pg";

import {
  SEED_POST,
  SEED_REPORT,
  TEST_EMAIL_LIKE,
  TEST_ORG_SLUG_LIKE,
  TEST_PASSWORD,
  TEST_USERS,
  type TestUserKey,
} from "./constants";

/**
 * Direct-to-Postgres helpers for the E2E suite.
 *
 * We talk to the DB with `pg` + raw SQL (NOT the Supabase MCP, per project
 * rules) using DIRECT_URL (the session pooler). Raw SQL keeps the test harness
 * independent of the app's `server-only` Prisma singleton and its bundler
 * concerns. Every write is confined to the test namespace (see constants.ts) so
 * cleanup can delete exactly what we created and never touch real data.
 *
 * Note: Prisma applies `@default(cuid())` in application code, not as a DB
 * default, so raw INSERTs must supply the primary key. Any unique string works
 * as an id column value — we use a prefixed UUID so seeded rows are obvious.
 */

function newId(prefix: string): string {
  return `e2e_${prefix}_${randomUUID().replace(/-/g, "")}`;
}

/** Run `fn` with a short-lived connection, always closing it (no lingering pool). */
export async function withClient<T>(fn: (client: Client) => Promise<T>): Promise<T> {
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "E2E DB helper: DIRECT_URL/DATABASE_URL is not set. Ensure .env.local is loaded.",
    );
  }
  const client = new Client({ connectionString });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

/**
 * Delete every row created by the suite. Ordered so audit rows are removed while
 * their actor/target ids still resolve, then orgs (cascades memberships,
 * invitations, org posts + their reports), then users (cascades personal posts,
 * reports, memberships, notifications, subscriptions, sessions, accounts).
 */
export async function cleanupTestData(): Promise<void> {
  await withClient(async (client) => {
    await client.query(
      `DELETE FROM audit_logs
         WHERE "actorId" IN (SELECT id FROM users WHERE email LIKE $1)
            OR "targetId" IN (SELECT id FROM users WHERE email LIKE $1)
            OR "targetId" IN (SELECT id FROM posts WHERE "authorId" IN (SELECT id FROM users WHERE email LIKE $1))
            OR "targetId" IN (SELECT id FROM reports WHERE "reporterId" IN (SELECT id FROM users WHERE email LIKE $1))
            OR "organizationId" IN (SELECT id FROM organizations WHERE slug LIKE $2)
            OR "targetId" IN (SELECT id FROM organizations WHERE slug LIKE $2)`,
      [TEST_EMAIL_LIKE, TEST_ORG_SLUG_LIKE],
    );
    await client.query(`DELETE FROM contact_messages WHERE email LIKE $1`, [TEST_EMAIL_LIKE]);
    await client.query(`DELETE FROM organizations WHERE slug LIKE $1`, [TEST_ORG_SLUG_LIKE]);
    await client.query(`DELETE FROM users WHERE email LIKE $1`, [TEST_EMAIL_LIKE]);
    await client.query(`DELETE FROM verification_tokens WHERE identifier LIKE $1`, [TEST_EMAIL_LIKE]);
    await client.query(`DELETE FROM password_reset_tokens WHERE "userId" NOT IN (SELECT id FROM users)`);
  });
}

export interface SeedResult {
  users: Record<TestUserKey, string>;
  postId: string;
  reportId: string;
}

/**
 * Create the fixed cast of test users plus one reported post (authored by
 * `target`, reported by `user`) that the moderation + admin specs act on.
 * Idempotent: cleans the namespace first.
 */
export async function seedTestData(): Promise<SeedResult> {
  await cleanupTestData();
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

  return withClient(async (client) => {
    const users = {} as Record<TestUserKey, string>;

    for (const key of Object.keys(TEST_USERS) as TestUserKey[]) {
      const u = TEST_USERS[key];
      const id = newId("user");
      await client.query(
        `INSERT INTO users (id, name, email, "emailVerified", "passwordHash", role, status, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, NOW(), $4, $5::"PlatformRole", 'ACTIVE'::"UserStatus", NOW(), NOW())`,
        [id, u.name, u.email, passwordHash, u.role],
      );
      users[key] = id;
    }

    const postId = newId("post");
    await client.query(
      `INSERT INTO posts (id, title, content, status, "authorId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'PUBLISHED'::"PostStatus", $4, NOW(), NOW())`,
      [postId, SEED_POST.title, SEED_POST.content, users.target],
    );

    const reportId = newId("report");
    await client.query(
      `INSERT INTO reports (id, "postId", "reporterId", reason, details, status, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4::"ReportReason", $5, 'OPEN'::"ReportStatus", NOW(), NOW())`,
      [reportId, postId, users.user, SEED_REPORT.reason, SEED_REPORT.details],
    );

    return { users, postId, reportId };
  });
}

/**
 * Fetch a PENDING invitation token for (org slug, email). The invite is written
 * asynchronously after the "Send invite" toast, so callers poll briefly.
 */
export async function getPendingInvitationToken(
  orgSlug: string,
  email: string,
  { attempts = 20, delayMs = 250 }: { attempts?: number; delayMs?: number } = {},
): Promise<string> {
  for (let i = 0; i < attempts; i++) {
    const token = await withClient(async (client) => {
      const res = await client.query<{ token: string }>(
        `SELECT i.token
           FROM invitations i
           JOIN organizations o ON o.id = i."organizationId"
          WHERE o.slug = $1 AND lower(i.email) = lower($2) AND i.status = 'PENDING'
          ORDER BY i."createdAt" DESC
          LIMIT 1`,
        [orgSlug, email],
      );
      return res.rows[0]?.token ?? null;
    });
    if (token) return token;
    await new Promise((r) => setTimeout(r, delayMs));
  }
  throw new Error(`No pending invitation token found for ${email} in org "${orgSlug}".`);
}

/** Resolve the (authoritative) slug of a just-created org by its unique name. */
export async function getOrgSlugByName(
  name: string,
  { attempts = 20, delayMs = 250 }: { attempts?: number; delayMs?: number } = {},
): Promise<string> {
  for (let i = 0; i < attempts; i++) {
    const slug = await withClient(async (client) => {
      const res = await client.query<{ slug: string }>(
        `SELECT slug FROM organizations WHERE name = $1 ORDER BY "createdAt" DESC LIMIT 1`,
        [name],
      );
      return res.rows[0]?.slug ?? null;
    });
    if (slug) return slug;
    await new Promise((r) => setTimeout(r, delayMs));
  }
  throw new Error(`No organization found with name "${name}".`);
}

/** Count audit rows for a given namespaced action (e.g. "post.hide"). */
export async function countAuditByAction(action: string): Promise<number> {
  return withClient(async (client) => {
    const res = await client.query<{ count: string }>(
      `SELECT COUNT(*)::int AS count FROM audit_logs WHERE action = $1`,
      [action],
    );
    return Number(res.rows[0]?.count ?? 0);
  });
}

/** Whether a contact message with the exact subject exists (email inbox check). */
export async function contactMessageExists(subject: string): Promise<boolean> {
  return withClient(async (client) => {
    const res = await client.query<{ count: string }>(
      `SELECT COUNT(*)::int AS count FROM contact_messages WHERE subject = $1`,
      [subject],
    );
    return Number(res.rows[0]?.count ?? 0) > 0;
  });
}
