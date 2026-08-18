import "server-only";

import { headers } from "next/headers";

import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";

/**
 * Audit log — append-only trail for admin / moderation / security actions
 * (Phase 11+). The `AuditLog` model is polymorphic: a namespaced `action`
 * string plus an optional `targetType` / `targetId` and free-form `metadata`.
 *
 * `writeAuditLog()` is the single reusable writer every privileged Server Action
 * must call after it mutates (see `src/app/admin/actions.ts`). It best-effort
 * captures the request IP + user-agent from the incoming headers so the trail is
 * forensically useful, and never throws in a way that would roll back the caller
 * (a failed audit write is logged, not propagated) — the action's own DB work is
 * the source of truth; the log is a side record.
 *
 * Reusable by later phases: Phase 12 (moderation) and Phase 13 (contact) write
 * through the same helper; the reader (`listAuditLogs`) powers the admin viewer.
 */

export interface WriteAuditLogInput {
  /** Namespaced action, e.g. "user.role.update", "org.delete", "flag.toggle". */
  action: string;
  /** The acting user (null = system/automated). */
  actorId?: string | null;
  /** Polymorphic target: a coarse type label, e.g. "user", "organization". */
  targetType?: string | null;
  /** Polymorphic target id. */
  targetId?: string | null;
  /** Organization the action relates to, when applicable. */
  organizationId?: string | null;
  /** Extra structured context (diffs, reasons). Stored as JSON. */
  metadata?: Prisma.InputJsonValue | null;
}

/** Best-effort read of the caller's IP + user-agent from the request headers. */
async function captureRequestContext(): Promise<{
  ip: string | null;
  userAgent: string | null;
}> {
  try {
    const h = await headers();
    const forwardedFor = h.get("x-forwarded-for");
    const ip =
      forwardedFor?.split(",")[0]?.trim() ||
      h.get("x-real-ip") ||
      null;
    return { ip, userAgent: h.get("user-agent") };
  } catch {
    // Called outside a request scope (e.g. a script/seed) — no headers.
    return { ip: null, userAgent: null };
  }
}

/**
 * Record an audit entry. Call AFTER the mutation succeeds so the trail reflects
 * committed state. Never let an audit failure surface to the user or undo the
 * action — it is logged and swallowed.
 */
export async function writeAuditLog(input: WriteAuditLogInput): Promise<void> {
  const { ip, userAgent } = await captureRequestContext();
  try {
    await db.auditLog.create({
      data: {
        action: input.action,
        actorId: input.actorId ?? null,
        targetType: input.targetType ?? null,
        targetId: input.targetId ?? null,
        organizationId: input.organizationId ?? null,
        metadata: input.metadata ?? Prisma.JsonNull,
        ip,
        userAgent,
      },
    });
  } catch (error) {
    console.error("[audit] failed to write audit log:", input.action, error);
  }
}

// ---------------------------------------------------------------------------
// Reads (admin audit-log viewer)
// ---------------------------------------------------------------------------

export interface AuditLogFilters {
  /** Exact action match (from the action dropdown). */
  action?: string;
  /** Exact target-type match (from the target dropdown). */
  targetType?: string;
  /** Exact actor id (drill-down from a user detail page). */
  actorId?: string;
  /** Free-text search across action / target / actor email + name. */
  q?: string;
  /** Inclusive lower bound on `createdAt`. */
  from?: Date;
  /** Inclusive upper bound on `createdAt`. */
  to?: Date;
}

export type AuditLogRow = Prisma.AuditLogGetPayload<{
  include: {
    actor: { select: { id: true; name: true; email: true; image: true } };
    organization: { select: { id: true; name: true; slug: true } };
  };
}>;

export interface AuditLogPage {
  rows: AuditLogRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

function buildAuditWhere(filters: AuditLogFilters): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};
  if (filters.action) where.action = filters.action;
  if (filters.targetType) where.targetType = filters.targetType;
  if (filters.actorId) where.actorId = filters.actorId;

  if (filters.from || filters.to) {
    where.createdAt = {};
    if (filters.from) where.createdAt.gte = filters.from;
    if (filters.to) where.createdAt.lte = filters.to;
  }

  const q = filters.q?.trim();
  if (q) {
    where.OR = [
      { action: { contains: q, mode: "insensitive" } },
      { targetType: { contains: q, mode: "insensitive" } },
      { targetId: { contains: q, mode: "insensitive" } },
      { actor: { is: { email: { contains: q, mode: "insensitive" } } } },
      { actor: { is: { name: { contains: q, mode: "insensitive" } } } },
    ];
  }
  return where;
}

/** Paginated + filtered audit entries, newest first. */
export async function listAuditLogs(
  filters: AuditLogFilters = {},
  pagination: { page?: number; pageSize?: number } = {},
): Promise<AuditLogPage> {
  const pageSize = Math.min(Math.max(pagination.pageSize ?? 25, 1), 100);
  const where = buildAuditWhere(filters);

  const total = await db.auditLog.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(pagination.page ?? 1, 1), pageCount);

  const rows = await db.auditLog.findMany({
    where,
    include: {
      actor: { select: { id: true, name: true, email: true, image: true } },
      organization: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return { rows, total, page, pageSize, pageCount };
}

/** The most recent audit entries (for the admin dashboard activity feed). */
export async function getRecentAuditLogs(limit = 8): Promise<AuditLogRow[]> {
  return db.auditLog.findMany({
    include: {
      actor: { select: { id: true, name: true, email: true, image: true } },
      organization: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

/** Distinct `action` values present in the log (for the filter dropdown). */
export async function getDistinctAuditActions(): Promise<string[]> {
  const rows = await db.auditLog.findMany({
    distinct: ["action"],
    select: { action: true },
    orderBy: { action: "asc" },
  });
  return rows.map((r) => r.action);
}

/** Distinct non-null `targetType` values present in the log. */
export async function getDistinctAuditTargetTypes(): Promise<string[]> {
  const rows = await db.auditLog.findMany({
    where: { targetType: { not: null } },
    distinct: ["targetType"],
    select: { targetType: true },
    orderBy: { targetType: "asc" },
  });
  return rows.map((r) => r.targetType).filter((t): t is string => Boolean(t));
}
