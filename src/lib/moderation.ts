import "server-only";

import { db } from "@/lib/db";
import {
  Prisma,
  type ReportReason,
  type ReportStatus,
} from "@/generated/prisma/client";

/**
 * Moderation data-access layer (Phase 12), server-only.
 *
 * Pure reads for the moderator queue. Authorization stays in the DAL
 * (`requireModerator()`); mutations + the audit trail live in
 * `src/app/moderation/actions.ts` / `src/lib/audit.ts`. The queue is truly
 * server-paginated + filtered (status / reason), mirroring the admin audit
 * viewer — the client never fetches the Prisma client.
 */

export const MODERATION_PAGE_SIZE = 20;

export type ModerationReportRow = Prisma.ReportGetPayload<{
  include: {
    post: {
      select: {
        id: true;
        title: true;
        content: true;
        status: true;
        authorId: true;
        organizationId: true;
        hiddenAt: true;
        author: {
          select: { id: true; name: true; email: true; role: true; status: true };
        };
        organization: { select: { id: true; name: true; slug: true } };
        _count: { select: { reports: true } };
      };
    };
    reporter: { select: { id: true; name: true; email: true; image: true } };
    resolvedBy: { select: { id: true; name: true; email: true } };
  };
}>;

export interface ModerationReportFilters {
  status?: ReportStatus;
  reason?: ReportReason;
}

export interface ModerationReportPage {
  rows: ModerationReportRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

function buildReportWhere(
  filters: ModerationReportFilters,
): Prisma.ReportWhereInput {
  const where: Prisma.ReportWhereInput = {};
  if (filters.status) where.status = filters.status;
  if (filters.reason) where.reason = filters.reason;
  return where;
}

const REPORT_INCLUDE = {
  post: {
    select: {
      id: true,
      title: true,
      content: true,
      status: true,
      authorId: true,
      organizationId: true,
      hiddenAt: true,
      author: {
        select: { id: true, name: true, email: true, role: true, status: true },
      },
      organization: { select: { id: true, name: true, slug: true } },
      _count: { select: { reports: true } },
    },
  },
  reporter: { select: { id: true, name: true, email: true, image: true } },
  resolvedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ReportInclude;

/**
 * Paginated + filtered reports for the moderation queue. Open reports first,
 * then newest. `pageSize` is clamped; `page` is clamped into range so an
 * out-of-bounds `?page=` never 500s.
 */
export async function listReports(
  filters: ModerationReportFilters = {},
  pagination: { page?: number; pageSize?: number } = {},
): Promise<ModerationReportPage> {
  const pageSize = Math.min(
    Math.max(pagination.pageSize ?? MODERATION_PAGE_SIZE, 1),
    100,
  );
  const where = buildReportWhere(filters);

  const total = await db.report.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(pagination.page ?? 1, 1), pageCount);

  const rows = await db.report.findMany({
    where,
    include: REPORT_INCLUDE,
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return { rows, total, page, pageSize, pageCount };
}

export interface ModerationCounts {
  open: number;
  resolved: number;
  dismissed: number;
  all: number;
  hiddenPosts: number;
}

/** Report counts by status (+ hidden-post count) for the queue header + chips. */
export async function getModerationCounts(): Promise<ModerationCounts> {
  const [grouped, hiddenPosts] = await Promise.all([
    db.report.groupBy({ by: ["status"], _count: { _all: true } }),
    db.post.count({ where: { status: "HIDDEN" } }),
  ]);

  const byStatus: Record<string, number> = {};
  let all = 0;
  for (const g of grouped) {
    byStatus[g.status] = g._count._all;
    all += g._count._all;
  }

  return {
    open: byStatus.OPEN ?? 0,
    resolved: byStatus.RESOLVED ?? 0,
    dismissed: byStatus.DISMISSED ?? 0,
    all,
    hiddenPosts,
  };
}

/** Does `reporterId` already have an OPEN report on `postId`? (dup guard) */
export async function hasOpenReport(
  postId: string,
  reporterId: string,
): Promise<boolean> {
  const existing = await db.report.findFirst({
    where: { postId, reporterId, status: "OPEN" },
    select: { id: true },
  });
  return Boolean(existing);
}

/** Post ids in `postIds` that `reporterId` currently has an OPEN report on. */
export async function openReportedPostIds(
  postIds: string[],
  reporterId: string,
): Promise<Set<string>> {
  if (postIds.length === 0) return new Set();
  const rows = await db.report.findMany({
    where: { reporterId, status: "OPEN", postId: { in: postIds } },
    select: { postId: true },
  });
  return new Set(rows.map((r) => r.postId));
}
