/**
 * NextStarter — database seed (Phase 18).
 *
 * Populates the schema with a believable starter dataset so every surface of
 * the app is demo-able right after setup:
 *   - Users: ADMIN, MODERATOR, a handful of regular users (one unverified)
 *   - Organizations with OWNER/ADMIN/MEMBER memberships + a pending invitation
 *   - Subscriptions (personal PRO + org TEAM) so billing/admin MRR shows data
 *   - Demo content (posts), a couple of open/resolved reports
 *   - Feature flags, app settings, notification prefs + notifications
 *   - Contact messages and audit-log entries for the admin panel
 *
 * Idempotent: every row uses a deterministic id or unique key with upsert, so
 * re-running `npm run db:seed` is safe.
 *
 * Dev credentials (all users): password `Password123!`
 *   admin@nextstarter.dev      -> PlatformRole.ADMIN
 *   moderator@nextstarter.dev  -> PlatformRole.MODERATOR
 *   demo@nextstarter.dev       -> regular user, OWNER of "Acme Corp"
 *
 * NOTE: Prisma 7's generated client uses extensionless imports, which plain
 * Node ESM cannot resolve. This script is executed with `jiti` (see the seed
 * command in prisma.config.ts) so TypeScript + those imports resolve cleanly.
 */
import { randomBytes } from "node:crypto";

import { loadEnvConfig } from "@next/env";

// Load `.env.local` exactly like the app + Prisma CLI do (Prisma 7 does not
// auto-load env files, and neither does the seed process).
loadEnvConfig(process.cwd());

import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

import { PrismaClient } from "../src/generated/prisma/client";
import {
  BillingInterval,
  ContactStatus,
  InvitationStatus,
  NotificationType,
  OrgRole,
  PlatformRole,
  PostStatus,
  ReportReason,
  ReportStatus,
  SubscriptionPlan,
  SubscriptionStatus,
  UserStatus,
} from "../src/generated/prisma/enums";

const PASSWORD = "Password123!";
const DAY_MS = 24 * 60 * 60 * 1000;

const now = () => new Date();
const daysAgo = (n: number) => new Date(Date.now() - n * DAY_MS);
const daysFromNow = (n: number) => new Date(Date.now() + n * DAY_MS);

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set — check .env.local");
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    const passwordHash = await bcrypt.hash(PASSWORD, 12);

    // ------------------------------------------------------------------
    // Users (upsert by email)
    // ------------------------------------------------------------------
    const users = [
      {
        email: "admin@nextstarter.dev",
        name: "Ada Admin",
        role: PlatformRole.ADMIN,
        emailVerified: now(),
      },
      {
        email: "moderator@nextstarter.dev",
        name: "Mia Moderator",
        role: PlatformRole.MODERATOR,
        emailVerified: now(),
      },
      {
        email: "demo@nextstarter.dev",
        name: "Demo User",
        role: PlatformRole.USER,
        emailVerified: now(),
      },
      {
        email: "alice@nextstarter.dev",
        name: "Alice Alvarez",
        role: PlatformRole.USER,
        emailVerified: now(),
      },
      {
        email: "bob@nextstarter.dev",
        name: "Bob Becker",
        role: PlatformRole.USER,
        emailVerified: now(),
      },
      {
        // Left unverified on purpose — shows the verify-email banner flow.
        email: "carol@nextstarter.dev",
        name: "Carol Chen",
        role: PlatformRole.USER,
        emailVerified: null,
      },
    ];

    const byEmail = new Map<string, string>();
    for (const u of users) {
      const row = await prisma.user.upsert({
        where: { email: u.email },
        update: {
          name: u.name,
          role: u.role,
          status: UserStatus.ACTIVE,
          passwordHash,
          emailVerified: u.emailVerified,
          deletedAt: null,
        },
        create: {
          email: u.email,
          name: u.name,
          role: u.role,
          status: UserStatus.ACTIVE,
          passwordHash,
          emailVerified: u.emailVerified,
        },
      });
      byEmail.set(u.email, row.id);
    }

    // ------------------------------------------------------------------
    // Organizations (upsert by slug) + memberships
    // ------------------------------------------------------------------
    const orgs = [
      { slug: "acme", name: "Acme Corp" },
      { slug: "globex", name: "Globex Industries" },
    ];

    const bySlug = new Map<string, string>();
    for (const o of orgs) {
      const row = await prisma.organization.upsert({
        where: { slug: o.slug },
        update: { name: o.name },
        create: o,
      });
      bySlug.set(o.slug, row.id);
    }

    const acmeId = bySlug.get("acme")!;
    const globexId = bySlug.get("globex")!;
    const adminId = byEmail.get("admin@nextstarter.dev")!;
    const moderatorId = byEmail.get("moderator@nextstarter.dev")!;
    const demoId = byEmail.get("demo@nextstarter.dev")!;
    const aliceId = byEmail.get("alice@nextstarter.dev")!;
    const bobId = byEmail.get("bob@nextstarter.dev")!;

    const memberships: Array<{
      userId: string;
      organizationId: string;
      role: OrgRole;
    }> = [
      { userId: demoId, organizationId: acmeId, role: OrgRole.OWNER },
      { userId: aliceId, organizationId: acmeId, role: OrgRole.ADMIN },
      { userId: bobId, organizationId: acmeId, role: OrgRole.MEMBER },
      { userId: adminId, organizationId: globexId, role: OrgRole.OWNER },
      { userId: moderatorId, organizationId: globexId, role: OrgRole.MEMBER },
    ];

    for (const m of memberships) {
      await prisma.membership.upsert({
        where: {
          userId_organizationId: {
            userId: m.userId,
            organizationId: m.organizationId,
          },
        },
        update: { role: m.role },
        create: m,
      });
    }

    // ------------------------------------------------------------------
    // Subscriptions (user XOR org — CHECK constraint)
    // ------------------------------------------------------------------
    const periodStart = daysAgo(12);
    const periodEnd = daysFromNow(18);

    await prisma.subscription.upsert({
      where: { id: "seed-sub-admin-pro" },
      update: {
        userId: adminId,
        plan: SubscriptionPlan.PRO,
        status: SubscriptionStatus.ACTIVE,
        interval: BillingInterval.MONTH,
        quantity: 1,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
      create: {
        id: "seed-sub-admin-pro",
        userId: adminId,
        plan: SubscriptionPlan.PRO,
        status: SubscriptionStatus.ACTIVE,
        interval: BillingInterval.MONTH,
        quantity: 1,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    });

    await prisma.subscription.upsert({
      where: { id: "seed-sub-acme-team" },
      update: {
        organizationId: acmeId,
        plan: SubscriptionPlan.TEAM,
        status: SubscriptionStatus.ACTIVE,
        interval: BillingInterval.YEAR,
        quantity: 2,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
      create: {
        id: "seed-sub-acme-team",
        organizationId: acmeId,
        plan: SubscriptionPlan.TEAM,
        status: SubscriptionStatus.ACTIVE,
        interval: BillingInterval.YEAR,
        quantity: 2,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    });

    // ------------------------------------------------------------------
    // Demo content (posts) — mix of personal + org-scoped, published + draft
    // ------------------------------------------------------------------
    const posts: Array<{
      id: string;
      title: string;
      slug: string | null;
      content: string;
      status: PostStatus;
      authorId: string;
      organizationId: string | null;
      createdAt: Date;
    }> = [
      {
        id: "seed-post-1",
        title: "Welcome to NextStarter",
        slug: "welcome-to-nextstarter",
        content:
          "A production-shaped SaaS starter built with Next.js 16, Prisma, Supabase Postgres, Auth.js, and Stripe. This post is seeded to give the blog and dashboard content something to render.",
        status: PostStatus.PUBLISHED,
        authorId: adminId,
        organizationId: null,
        createdAt: daysAgo(20),
      },
      {
        id: "seed-post-2",
        title: "Why we chose Next.js 16",
        slug: "why-nextjs-16",
        content:
          "App Router, React Server Components, and the modern toolchain made Next.js 16 the obvious choice for a starter that needs to ship fast and stay boring in production.",
        status: PostStatus.PUBLISHED,
        authorId: adminId,
        organizationId: null,
        createdAt: daysAgo(15),
      },
      {
        id: "seed-post-3",
        title: "Shipping a SaaS starter in phases",
        slug: "shipping-in-phases",
        content:
          "Auth first, then authorization, then the UI, then billing. Building the NextStarter in strict phases kept every layer testable and the schema stable.",
        status: PostStatus.PUBLISHED,
        authorId: demoId,
        organizationId: acmeId,
        createdAt: daysAgo(10),
      },
      {
        id: "seed-post-4",
        title: "Moderation is a feature, not an afterthought",
        slug: null,
        content:
          "Reports, a moderation queue, suspensions, and audit logs belong in the starter — every real product needs them eventually.",
        status: PostStatus.PUBLISHED,
        authorId: moderatorId,
        organizationId: globexId,
        createdAt: daysAgo(6),
      },
      {
        id: "seed-post-5",
        title: "Draft: Roadmap for Q3",
        slug: null,
        content: "Work-in-progress notes for the next quarter. Not published yet.",
        status: PostStatus.DRAFT,
        authorId: aliceId,
        organizationId: acmeId,
        createdAt: daysAgo(2),
      },
      {
        id: "seed-post-6",
        title: "Stripe billing deep dive",
        slug: "stripe-billing-deep-dive",
        content:
          "Checkout sessions, webhooks with idempotency, and the Customer Portal — wired so subscriptions stay in sync with the local database.",
        status: PostStatus.PUBLISHED,
        authorId: bobId,
        organizationId: null,
        createdAt: daysAgo(1),
      },
    ];

    for (const p of posts) {
      await prisma.post.upsert({
        where: { id: p.id },
        update: {
          title: p.title,
          slug: p.slug,
          content: p.content,
          status: p.status,
          authorId: p.authorId,
          organizationId: p.organizationId,
        },
        create: { ...p, createdAt: p.createdAt },
      });
    }

    // ------------------------------------------------------------------
    // Reports (open + resolved, so the moderation queue has both states)
    // ------------------------------------------------------------------
    await prisma.report.upsert({
      where: { id: "seed-report-1" },
      update: {
        postId: "seed-post-2",
        reporterId: bobId,
        reason: ReportReason.SPAM,
        details: "Looks like spammy link-farming in the comments.",
        status: ReportStatus.OPEN,
      },
      create: {
        id: "seed-report-1",
        postId: "seed-post-2",
        reporterId: bobId,
        reason: ReportReason.SPAM,
        details: "Looks like spammy link-farming in the comments.",
        status: ReportStatus.OPEN,
      },
    });

    await prisma.report.upsert({
      where: { id: "seed-report-2" },
      update: {
        postId: "seed-post-3",
        reporterId: aliceId,
        reason: ReportReason.OTHER,
        details: "Resolved during QA — no action needed.",
        status: ReportStatus.RESOLVED,
        resolvedById: moderatorId,
        resolvedAt: daysAgo(4),
        resolutionNote: "Reviewed; nothing to hide.",
      },
      create: {
        id: "seed-report-2",
        postId: "seed-post-3",
        reporterId: aliceId,
        reason: ReportReason.OTHER,
        details: "Resolved during QA — no action needed.",
        status: ReportStatus.RESOLVED,
        resolvedById: moderatorId,
        resolvedAt: daysAgo(4),
        resolutionNote: "Reviewed; nothing to hide.",
      },
    });

    // ------------------------------------------------------------------
    // Feature flags + app settings
    // ------------------------------------------------------------------
    const flags = [
      {
        key: "beta-widget",
        name: "Beta widget",
        description: "Show the experimental beta widget.",
        enabled: true,
        rolloutPercentage: 50,
      },
      {
        key: "new-onboarding",
        name: "New onboarding flow",
        description: "Roll out the redesigned onboarding flow.",
        enabled: false,
        rolloutPercentage: 0,
      },
      {
        key: "api-v2",
        name: "API v2 endpoints",
        description: "Serve v2 API endpoints to all clients.",
        enabled: true,
        rolloutPercentage: 100,
      },
    ];

    for (const f of flags) {
      await prisma.featureFlag.upsert({
        where: { key: f.key },
        update: f,
        create: f,
      });
    }

    const settings = [
      {
        key: "site.announcement",
        value: "Welcome to the NextStarter demo 🎉",
        description: "Banner text shown on the marketing site.",
      },
      {
        key: "signups.enabled",
        value: true,
        description: "Whether public sign-ups are open.",
      },
    ];

    for (const s of settings) {
      await prisma.appSetting.upsert({
        where: { key: s.key },
        update: { value: s.value, description: s.description },
        create: s,
      });
    }

    // ------------------------------------------------------------------
    // Notification preferences + a couple of notifications
    // ------------------------------------------------------------------
    await prisma.notificationPreference.upsert({
      where: { id: "seed-pref-admin" },
      update: { userId: adminId },
      create: { id: "seed-pref-admin", userId: adminId },
    });

    await prisma.notificationPreference.upsert({
      where: { id: "seed-pref-demo" },
      update: { userId: demoId, emailMarketing: true },
      create: {
        id: "seed-pref-demo",
        userId: demoId,
        emailMarketing: true,
      },
    });

    await prisma.notification.upsert({
      where: { id: "seed-notif-1" },
      update: {
        userId: demoId,
        type: NotificationType.WELCOME,
        title: "Welcome to NextStarter!",
        body: "Your account is ready — explore the dashboard to get started.",
        url: "/dashboard",
      },
      create: {
        id: "seed-notif-1",
        userId: demoId,
        type: NotificationType.WELCOME,
        title: "Welcome to NextStarter!",
        body: "Your account is ready — explore the dashboard to get started.",
        url: "/dashboard",
        createdAt: daysAgo(12),
      },
    });

    await prisma.notification.upsert({
      where: { id: "seed-notif-2" },
      update: {
        userId: demoId,
        type: NotificationType.ORG_MEMBER_JOINED,
        title: "Alice joined Acme Corp",
        body: "Alice Alvarez accepted her invitation to Acme Corp.",
        url: "/dashboard/organizations/acme/members",
        readAt: daysAgo(3),
      },
      create: {
        id: "seed-notif-2",
        userId: demoId,
        type: NotificationType.ORG_MEMBER_JOINED,
        title: "Alice joined Acme Corp",
        body: "Alice Alvarez accepted her invitation to Acme Corp.",
        url: "/dashboard/organizations/acme/members",
        readAt: daysAgo(3),
        createdAt: daysAgo(3),
      },
    });

    // ------------------------------------------------------------------
    // Contact messages (admin inbox demo data)
    // ------------------------------------------------------------------
    await prisma.contactMessage.upsert({
      where: { id: "seed-contact-1" },
      update: {
        name: "Jordan Smith",
        email: "jordan@example.com",
        subject: "Pricing question",
        message:
          "Does the Team plan include audit logs and a dedicated support channel?",
        status: ContactStatus.NEW,
      },
      create: {
        id: "seed-contact-1",
        name: "Jordan Smith",
        email: "jordan@example.com",
        subject: "Pricing question",
        message:
          "Does the Team plan include audit logs and a dedicated support channel?",
        status: ContactStatus.NEW,
        createdAt: daysAgo(2),
      },
    });

    await prisma.contactMessage.upsert({
      where: { id: "seed-contact-2" },
      update: {
        userId: demoId,
        name: "Demo User",
        email: "demo@nextstarter.dev",
        subject: "Thanks for the quick reply",
        message: "Your support team got back to me in minutes. Impressive!",
        status: ContactStatus.RESPONDED,
        respondedById: adminId,
        respondedAt: daysAgo(1),
      },
      create: {
        id: "seed-contact-2",
        userId: demoId,
        name: "Demo User",
        email: "demo@nextstarter.dev",
        subject: "Thanks for the quick reply",
        message: "Your support team got back to me in minutes. Impressive!",
        status: ContactStatus.RESPONDED,
        respondedById: adminId,
        respondedAt: daysAgo(1),
        createdAt: daysAgo(1),
      },
    });

    // ------------------------------------------------------------------
    // Audit log entries (admin audit viewer demo data)
    // ------------------------------------------------------------------
    await prisma.auditLog.upsert({
      where: { id: "seed-audit-1" },
      update: {
        action: "seed.run",
        metadata: { source: "prisma/seed.ts" },
      },
      create: {
        id: "seed-audit-1",
        action: "seed.run",
        metadata: { source: "prisma/seed.ts" },
      },
    });

    await prisma.auditLog.upsert({
      where: { id: "seed-audit-2" },
      update: {
        actorId: adminId,
        action: "org.create",
        targetType: "organization",
        targetId: acmeId,
        metadata: { slug: "acme" },
      },
      create: {
        id: "seed-audit-2",
        actorId: adminId,
        action: "org.create",
        targetType: "organization",
        targetId: acmeId,
        metadata: { slug: "acme" },
        createdAt: daysAgo(20),
      },
    });

    // ------------------------------------------------------------------
    // Pending invitation (carol -> Acme Corp)
    // ------------------------------------------------------------------
    await prisma.invitation.upsert({
      where: { id: "seed-invite-1" },
      update: {
        organizationId: acmeId,
        email: "carol@nextstarter.dev",
        role: OrgRole.MEMBER,
        invitedById: demoId,
        token: randomBytes(32).toString("hex"),
        status: InvitationStatus.PENDING,
        expiresAt: daysFromNow(7),
      },
      create: {
        id: "seed-invite-1",
        organizationId: acmeId,
        email: "carol@nextstarter.dev",
        role: OrgRole.MEMBER,
        invitedById: demoId,
        token: randomBytes(32).toString("hex"),
        status: InvitationStatus.PENDING,
        expiresAt: daysFromNow(7),
        createdAt: daysAgo(1),
      },
    });

    // ------------------------------------------------------------------
    // Summary
    // ------------------------------------------------------------------
    const [userCount, orgCount, membershipCount, postCount, subCount] =
      await Promise.all([
        prisma.user.count(),
        prisma.organization.count(),
        prisma.membership.count(),
        prisma.post.count(),
        prisma.subscription.count(),
      ]);

    console.log("✔ Seed complete");
    console.log(`  users: ${userCount}`);
    console.log(`  organizations: ${orgCount}`);
    console.log(`  memberships: ${membershipCount}`);
    console.log(`  posts: ${postCount}`);
    console.log(`  subscriptions: ${subCount}`);
    console.log(`  log in as admin@nextstarter.dev / ${PASSWORD}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
