import type { Metadata } from "next";
import { CircleCheckBig, CircleSlash, EyeOff, Flag } from "lucide-react";

import { requireModerator } from "@/lib/dal";
import { getModerationCounts, listReports } from "@/lib/moderation";
import { PLATFORM_ROLE_RANK } from "@/lib/permissions";
import { formatNumber } from "@/lib/utils";
import { REPORT_REASONS, type ReportReasonValue } from "@/lib/validations/moderation";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { ModerationFilters } from "@/components/moderation/moderation-filters";
import { ModerationPagination } from "@/components/moderation/moderation-pagination";
import { ReportCard, type ReportCardData } from "@/components/moderation/report-card";
import { EmptyState } from "@/components/ui/empty-state";
import { ReportStatus } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Queue" };

/** Normalize the `?status=` chip value → a `ReportStatus` filter (or none). */
function statusFilterFor(chip: string): ReportStatus | undefined {
  switch (chip) {
    case "resolved":
      return ReportStatus.RESOLVED;
    case "dismissed":
      return ReportStatus.DISMISSED;
    case "all":
      return undefined;
    case "open":
    default:
      return ReportStatus.OPEN;
  }
}

const STATUS_CHIP_VALUES = new Set(["open", "resolved", "dismissed", "all"]);

export default async function ModerationQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; reason?: string; page?: string }>;
}) {
  const moderator = await requireModerator();
  const sp = await searchParams;

  const statusChip = sp.status && STATUS_CHIP_VALUES.has(sp.status) ? sp.status : "open";
  const reason: ReportReasonValue | undefined =
    sp.reason && (REPORT_REASONS as readonly string[]).includes(sp.reason)
      ? (sp.reason as ReportReasonValue)
      : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const [counts, result] = await Promise.all([
    getModerationCounts(),
    listReports(
      { status: statusFilterFor(statusChip), reason },
      { page },
    ),
  ]);

  const reports: ReportCardData[] = result.rows.map((r) => ({
    id: r.id,
    reason: r.reason,
    status: r.status,
    details: r.details,
    createdAt: r.createdAt,
    resolutionNote: r.resolutionNote,
    resolvedAt: r.resolvedAt,
    reporterLabel: r.reporter.name ?? r.reporter.email,
    resolvedByLabel: r.resolvedBy
      ? r.resolvedBy.name ?? r.resolvedBy.email
      : null,
    post: {
      id: r.post.id,
      title: r.post.title,
      content: r.post.content,
      status: r.post.status,
      authorId: r.post.authorId,
      authorLabel: r.post.author.name ?? r.post.author.email,
      authorRole: r.post.author.role,
      organizationName: r.post.organization?.name ?? null,
      reportCount: r.post._count.reports,
    },
    // A moderator may only warn/suspend authors strictly below their own role,
    // and never themselves. Enforced again in every action.
    canSanctionAuthor:
      r.post.author.id !== moderator.id &&
      PLATFORM_ROLE_RANK[r.post.author.role] < PLATFORM_ROLE_RANK[moderator.role],
  }));

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Moderation"
        title="Report queue"
        description="Review reported content and take action. Every action is recorded in the audit log."
      />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Open reports"
          value={formatNumber(counts.open)}
          icon={Flag}
          accent={counts.open > 0 ? "warning" : "muted"}
        />
        <StatCard
          label="Resolved"
          value={formatNumber(counts.resolved)}
          icon={CircleCheckBig}
          accent="success"
        />
        <StatCard
          label="Dismissed"
          value={formatNumber(counts.dismissed)}
          icon={CircleSlash}
        />
        <StatCard
          label="Hidden posts"
          value={formatNumber(counts.hiddenPosts)}
          icon={EyeOff}
        />
      </section>

      <ModerationFilters
        current={{ status: statusChip, reason: reason ?? "" }}
        counts={counts}
      />

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <p className="tabular-nums">
          {result.total} {result.total === 1 ? "report" : "reports"}
        </p>
        <p>
          Page {result.page} of {result.pageCount}
        </p>
      </div>

      {reports.length === 0 ? (
        <EmptyState
          icon={<Flag />}
          title="Nothing to review"
          description="No reports match this filter. New reports will appear here."
        />
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <ReportCard key={report.id} report={report} />
          ))}
        </div>
      )}

      <div className="flex justify-end">
        <ModerationPagination
          page={result.page}
          pageCount={result.pageCount}
          filters={{ status: statusChip, reason: reason ?? "" }}
        />
      </div>
    </div>
  );
}
