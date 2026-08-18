import "server-only";

import { db } from "@/lib/db";
import { PLANS, type PlanId } from "@/lib/plans";
import { getRecentAuditLogs, type AuditLogRow } from "@/lib/audit";
import {
  PlatformRole,
  SubscriptionStatus,
  UserStatus,
  type ContactStatus,
  type ReportStatus,
  type Prisma,
} from "@/generated/prisma/client";

/**
 * Admin panel data-access layer (Phase 11), server-only.
 *
 * Pure reads + derived metrics for the admin surface. Authorization stays in the
 * DAL (`requireAdmin()`); mutations + the audit trail live in
 * `src/app/admin/actions.ts` / `src/lib/audit.ts`. Subscription/MRR figures are
 * derived from the LOCAL `Subscription` table (kept fresh by the Stripe webhook)
 * — we never call Stripe per-request for dashboards (see build-log Phase 10).
 *
 * List loaders are intentionally bounded (`ADMIN_LIST_LIMIT`) and fed to the
 * client `DataTable` (instant search/sort/paginate). For a very large install a
 * server-paginated variant would replace these; the audit-log viewer already
 * demonstrates true server-side pagination + filtering (`src/lib/audit.ts`).
 */

/** Upper bound on rows sent to a client `DataTable`. */
export const ADMIN_LIST_LIMIT = 1000;

/** Statuses that represent live, revenue-generating access. */
const REVENUE_STATUSES: SubscriptionStatus[] = [
  SubscriptionStatus.ACTIVE,
  SubscriptionStatus.TRIALING,
  SubscriptionStatus.PAST_DUE,
];

// ---------------------------------------------------------------------------
// MRR
// ---------------------------------------------------------------------------

/** Monthly-normalized unit price (whole USD) for a plan on a given interval. */
function monthlyUnitUsd(plan: string, interval: string | null): number {
  const p = PLANS.find((x) => x.id === plan);
  if (!p) return 0;
  // `price.annual` is already expressed as the EFFECTIVE monthly price when
  // billed yearly, so no /12 is needed here.
  return interval === "YEAR" ? p.price.annual : p.price.monthly;
}

/**
 * Monthly recurring revenue contributed by a single subscription row (whole
 * USD). Zero for free/inactive rows. Multiplies by `quantity` so per-seat plans
 * are counted correctly; flat plans carry `quantity = 1`.
 */
export function rowMrrUsd(sub: {
  plan: string;
  status: string;
  interval: string | null;
  quantity: number;
}): number {
  if (sub.plan === "FREE") return 0;
  if (!REVENUE_STATUSES.includes(sub.status as SubscriptionStatus)) return 0;
  return monthlyUnitUsd(sub.plan, sub.interval) * Math.max(1, sub.quantity);
}

// ---------------------------------------------------------------------------
// Dashboard overview
// ---------------------------------------------------------------------------

export interface SignupPoint {
  /** Local `YYYY-MM-DD`. */
  date: string;
  count: number;
}

export interface AdminRecentUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: PlatformRole;
  status: UserStatus;
  createdAt: Date;
}

export interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  newUsers30d: number;
  organizationCount: number;
  activeSubscriptions: number;
  mrrUsd: number;
  arrUsd: number;
  openReports: number;
  newContactMessages: number;
  signups: SignupPoint[];
  recentUsers: AdminRecentUser[];
  recentAudit: AuditLogRow[];
}

/** Local `YYYY-MM-DD` key for day-bucketing (consistent with the axis build). */
function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Build a zero-filled series of the last `days` calendar days (oldest first). */
function emptySignupSeries(days: number): SignupPoint[] {
  const series: SignupPoint[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    series.push({ date: dayKey(d), count: 0 });
  }
  return series;
}

const SIGNUP_WINDOW_DAYS = 30;

/** All headline metrics for the admin dashboard, computed in parallel. */
export async function getAdminOverview(): Promise<AdminOverview> {
  const since = new Date();
  since.setDate(since.getDate() - (SIGNUP_WINDOW_DAYS - 1));
  since.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    activeUsers,
    newUsers30d,
    organizationCount,
    revenueSubs,
    openReports,
    newContactMessages,
    signupRows,
    recentUsers,
    recentAudit,
  ] = await Promise.all([
    db.user.count({ where: { status: { not: UserStatus.DELETED } } }),
    db.user.count({ where: { status: UserStatus.ACTIVE } }),
    db.user.count({
      where: {
        status: { not: UserStatus.DELETED },
        createdAt: { gte: since },
      },
    }),
    db.organization.count(),
    db.subscription.findMany({
      where: { status: { in: REVENUE_STATUSES }, NOT: { plan: "FREE" } },
      select: { plan: true, status: true, interval: true, quantity: true },
    }),
    db.report.count({ where: { status: "OPEN" } }),
    db.contactMessage.count({ where: { status: "NEW" } }),
    db.user.findMany({
      where: { status: { not: UserStatus.DELETED }, createdAt: { gte: since } },
      select: { createdAt: true },
    }),
    db.user.findMany({
      where: { status: { not: UserStatus.DELETED } },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        status: true,
        createdAt: true,
      },
    }),
    getRecentAuditLogs(8),
  ]);

  const mrrUsd = revenueSubs.reduce((sum, s) => sum + rowMrrUsd(s), 0);

  const signups = emptySignupSeries(SIGNUP_WINDOW_DAYS);
  const index = new Map(signups.map((p, i) => [p.date, i]));
  for (const row of signupRows) {
    const i = index.get(dayKey(row.createdAt));
    if (i !== undefined) signups[i]!.count += 1;
  }

  return {
    totalUsers,
    activeUsers,
    newUsers30d,
    organizationCount,
    activeSubscriptions: revenueSubs.length,
    mrrUsd,
    arrUsd: mrrUsd * 12,
    openReports,
    newContactMessages,
    signups,
    recentUsers,
    recentAudit,
  };
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export interface AdminUserRow {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: PlatformRole;
  status: UserStatus;
  emailVerified: boolean;
  createdAt: Date;
  organizationCount: number;
  planId: PlanId | "FREE";
}

/** Bounded, sortable list of users for the admin users table. */
export async function listAdminUsers(
  limit = ADMIN_LIST_LIMIT,
): Promise<AdminUserRow[]> {
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      status: true,
      emailVerified: true,
      createdAt: true,
      _count: { select: { memberships: true } },
      subscriptions: {
        where: { status: { in: REVENUE_STATUSES }, NOT: { plan: "FREE" } },
        select: { plan: true },
        orderBy: { updatedAt: "desc" },
        take: 1,
      },
    },
  });

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    role: u.role,
    status: u.status,
    emailVerified: Boolean(u.emailVerified),
    createdAt: u.createdAt,
    organizationCount: u._count.memberships,
    planId: (u.subscriptions[0]?.plan ?? "FREE") as PlanId | "FREE",
  }));
}

export type AdminUserDetail = Prisma.UserGetPayload<{
  select: {
    id: true;
    name: true;
    email: true;
    image: true;
    role: true;
    status: true;
    emailVerified: true;
    createdAt: true;
    updatedAt: true;
    suspendedUntil: true;
    bannedAt: true;
    deletedAt: true;
    stripeCustomerId: true;
    memberships: {
      select: {
        id: true;
        role: true;
        createdAt: true;
        organization: { select: { id: true; name: true; slug: true; image: true } };
      };
    };
    subscriptions: true;
    accounts: { select: { provider: true } };
    _count: { select: { posts: true; reportsMade: true; auditLogs: true } };
  };
}>;

/** Full detail for a single user (memberships, subscriptions, providers). */
export async function getAdminUser(id: string): Promise<AdminUserDetail | null> {
  return db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      status: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
      suspendedUntil: true,
      bannedAt: true,
      deletedAt: true,
      stripeCustomerId: true,
      memberships: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          role: true,
          createdAt: true,
          organization: {
            select: { id: true, name: true, slug: true, image: true },
          },
        },
      },
      subscriptions: { orderBy: { updatedAt: "desc" } },
      accounts: { select: { provider: true } },
      _count: { select: { posts: true, reportsMade: true, auditLogs: true } },
    },
  });
}

// ---------------------------------------------------------------------------
// Admin invariants (never let an admin lock the platform out of admins)
// ---------------------------------------------------------------------------

/** How many ACTIVE admins exist right now. */
export async function countActiveAdmins(): Promise<number> {
  return db.user.count({
    where: { role: PlatformRole.ADMIN, status: UserStatus.ACTIVE },
  });
}

/** Is there at least one ACTIVE admin OTHER than `userId`? */
export async function otherActiveAdminsExist(userId: string): Promise<boolean> {
  const count = await db.user.count({
    where: {
      role: PlatformRole.ADMIN,
      status: UserStatus.ACTIVE,
      NOT: { id: userId },
    },
  });
  return count > 0;
}

// ---------------------------------------------------------------------------
// Organizations
// ---------------------------------------------------------------------------

export interface AdminOrgRow {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  createdAt: Date;
  memberCount: number;
  ownerEmail: string | null;
  planId: PlanId | "FREE";
  subscriptionStatus: string | null;
}

/** Bounded list of organizations for the admin orgs table. */
export async function listAdminOrganizations(
  limit = ADMIN_LIST_LIMIT,
): Promise<AdminOrgRow[]> {
  const orgs = await db.organization.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
      createdAt: true,
      _count: { select: { memberships: true } },
      memberships: {
        where: { role: "OWNER" },
        take: 1,
        select: { user: { select: { email: true } } },
      },
      subscriptions: {
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: { plan: true, status: true },
      },
    },
  });

  return orgs.map((o) => {
    const sub = o.subscriptions[0];
    const isPaidActive =
      sub &&
      sub.plan !== "FREE" &&
      REVENUE_STATUSES.includes(sub.status as SubscriptionStatus);
    return {
      id: o.id,
      name: o.name,
      slug: o.slug,
      image: o.image,
      createdAt: o.createdAt,
      memberCount: o._count.memberships,
      ownerEmail: o.memberships[0]?.user.email ?? null,
      planId: (isPaidActive ? sub!.plan : "FREE") as PlanId | "FREE",
      subscriptionStatus: sub?.status ?? null,
    };
  });
}

export type AdminOrgDetail = Prisma.OrganizationGetPayload<{
  select: {
    id: true;
    name: true;
    slug: true;
    image: true;
    stripeCustomerId: true;
    createdAt: true;
    updatedAt: true;
    memberships: {
      select: {
        id: true;
        role: true;
        createdAt: true;
        user: {
          select: { id: true; name: true; email: true; image: true; status: true };
        };
      };
    };
    subscriptions: true;
    _count: { select: { memberships: true; invitations: true; posts: true } };
  };
}>;

/** Full detail for a single organization (members + subscription). */
export async function getAdminOrganization(
  id: string,
): Promise<AdminOrgDetail | null> {
  return db.organization.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
      stripeCustomerId: true,
      createdAt: true,
      updatedAt: true,
      memberships: {
        orderBy: [{ role: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          role: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              status: true,
            },
          },
        },
      },
      subscriptions: { orderBy: { updatedAt: "desc" } },
      _count: { select: { memberships: true, invitations: true, posts: true } },
    },
  });
}

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------

export interface AdminSubscriptionRow {
  id: string;
  plan: string;
  status: string;
  interval: string | null;
  quantity: number;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: Date | null;
  createdAt: Date;
  stripeSubscriptionId: string | null;
  ownerType: "user" | "organization" | "unassigned";
  ownerId: string | null;
  ownerLabel: string;
  ownerSlug: string | null;
  mrrUsd: number;
}

/** Bounded list of all subscriptions joined to their user/org owner. */
export async function listAdminSubscriptions(
  limit = ADMIN_LIST_LIMIT,
): Promise<AdminSubscriptionRow[]> {
  const subs = await db.subscription.findMany({
    orderBy: { updatedAt: "desc" },
    take: limit,
    include: {
      user: { select: { id: true, name: true, email: true } },
      organization: { select: { id: true, name: true, slug: true } },
    },
  });

  return subs.map((s) => {
    let ownerType: AdminSubscriptionRow["ownerType"] = "unassigned";
    let ownerId: string | null = null;
    let ownerLabel = "Unassigned";
    let ownerSlug: string | null = null;
    if (s.user) {
      ownerType = "user";
      ownerId = s.user.id;
      ownerLabel = s.user.name ?? s.user.email;
    } else if (s.organization) {
      ownerType = "organization";
      ownerId = s.organization.id;
      ownerLabel = s.organization.name;
      ownerSlug = s.organization.slug;
    }
    return {
      id: s.id,
      plan: s.plan,
      status: s.status,
      interval: s.interval,
      quantity: s.quantity,
      cancelAtPeriodEnd: s.cancelAtPeriodEnd,
      currentPeriodEnd: s.currentPeriodEnd,
      createdAt: s.createdAt,
      stripeSubscriptionId: s.stripeSubscriptionId,
      ownerType,
      ownerId,
      ownerLabel,
      ownerSlug,
      mrrUsd: rowMrrUsd(s),
    };
  });
}

export interface SubscriptionTotals {
  mrrUsd: number;
  arrUsd: number;
  activeCount: number;
  totalCount: number;
}

/** Aggregate MRR/ARR + counts across a list of subscription rows. */
export function summarizeSubscriptions(
  rows: AdminSubscriptionRow[],
): SubscriptionTotals {
  const mrrUsd = rows.reduce((sum, r) => sum + r.mrrUsd, 0);
  const activeCount = rows.filter((r) => r.mrrUsd > 0).length;
  return {
    mrrUsd,
    arrUsd: mrrUsd * 12,
    activeCount,
    totalCount: rows.length,
  };
}

// ---------------------------------------------------------------------------
// Contact inbox (Phase 13 extends: public form + reply email)
// ---------------------------------------------------------------------------

export type AdminContactRow = Prisma.ContactMessageGetPayload<{
  select: {
    id: true;
    name: true;
    email: true;
    subject: true;
    status: true;
    createdAt: true;
    respondedAt: true;
  };
}>;

/** Contact messages, optionally filtered by status, newest first. */
export async function listContactMessages(
  status?: ContactStatus,
): Promise<AdminContactRow[]> {
  return db.contactMessage.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: ADMIN_LIST_LIMIT,
    select: {
      id: true,
      name: true,
      email: true,
      subject: true,
      status: true,
      createdAt: true,
      respondedAt: true,
    },
  });
}

export type AdminContactDetail = Prisma.ContactMessageGetPayload<{
  include: {
    user: { select: { id: true; name: true; email: true; image: true } };
    respondedBy: { select: { id: true; name: true; email: true } };
  };
}>;

export async function getContactMessage(
  id: string,
): Promise<AdminContactDetail | null> {
  return db.contactMessage.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, image: true } },
      respondedBy: { select: { id: true, name: true, email: true } },
    },
  });
}

/** Count of contact messages grouped by status (for the filter tabs). */
export async function contactStatusCounts(): Promise<Record<string, number>> {
  const grouped = await db.contactMessage.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  const out: Record<string, number> = {};
  let total = 0;
  for (const g of grouped) {
    out[g.status] = g._count._all;
    total += g._count._all;
  }
  out.ALL = total;
  return out;
}

// ---------------------------------------------------------------------------
// Moderation queue (READ-ONLY view; Phase 12 adds the moderator action toolset)
// ---------------------------------------------------------------------------

export type AdminReportRow = Prisma.ReportGetPayload<{
  include: {
    post: {
      select: {
        id: true;
        title: true;
        status: true;
        authorId: true;
        author: { select: { id: true; name: true; email: true } };
      };
    };
    reporter: { select: { id: true; name: true; email: true } };
    resolvedBy: { select: { id: true; name: true; email: true } };
  };
}>;

/** Reports, optionally filtered by status, newest first (open first by default). */
export async function listModerationReports(
  status?: ReportStatus,
): Promise<AdminReportRow[]> {
  return db.report.findMany({
    where: status ? { status } : undefined,
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: ADMIN_LIST_LIMIT,
    include: {
      post: {
        select: {
          id: true,
          title: true,
          status: true,
          authorId: true,
          author: { select: { id: true, name: true, email: true } },
        },
      },
      reporter: { select: { id: true, name: true, email: true } },
      resolvedBy: { select: { id: true, name: true, email: true } },
    },
  });
}

export interface ModerationOverview {
  openReports: number;
  resolvedReports: number;
  dismissedReports: number;
  hiddenPosts: number;
  counts: Record<string, number>;
}

export async function getModerationOverview(): Promise<ModerationOverview> {
  const [grouped, hiddenPosts] = await Promise.all([
    db.report.groupBy({ by: ["status"], _count: { _all: true } }),
    db.post.count({ where: { status: "HIDDEN" } }),
  ]);
  const counts: Record<string, number> = {};
  let total = 0;
  for (const g of grouped) {
    counts[g.status] = g._count._all;
    total += g._count._all;
  }
  counts.ALL = total;
  return {
    openReports: counts.OPEN ?? 0,
    resolvedReports: counts.RESOLVED ?? 0,
    dismissedReports: counts.DISMISSED ?? 0,
    hiddenPosts,
    counts,
  };
}
