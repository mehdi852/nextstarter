import type { Metadata } from "next";

import { requireAdmin } from "@/lib/dal";
import {
  getDistinctAuditActions,
  getDistinctAuditTargetTypes,
  listAuditLogs,
  type AuditLogFilters,
} from "@/lib/audit";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/page-header";
import { AuditFilters } from "@/components/admin/audit-filters";
import { AuditPagination } from "@/components/admin/audit-pagination";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollText } from "lucide-react";

export const metadata: Metadata = { title: "Audit log" };

function parseDate(value: string | undefined, endOfDay = false): Date | undefined {
  if (!value) return undefined;
  const d = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function shortId(id: string | null): string {
  if (!id) return "";
  return id.length > 10 ? `${id.slice(0, 8)}…` : id;
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    action?: string;
    targetType?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
}) {
  await requireAdmin();
  const sp = await searchParams;

  const currentValues = {
    q: sp.q,
    action: sp.action,
    targetType: sp.targetType,
    from: sp.from,
    to: sp.to,
  };

  const filters: AuditLogFilters = {
    q: sp.q,
    action: sp.action,
    targetType: sp.targetType,
    from: parseDate(sp.from),
    to: parseDate(sp.to, true),
  };
  const page = Math.max(1, Number(sp.page) || 1);

  const [actions, targetTypes, result] = await Promise.all([
    getDistinctAuditActions(),
    getDistinctAuditTargetTypes(),
    listAuditLogs(filters, { page }),
  ]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Admin"
        title="Audit log"
        description="Every admin, moderation, and security action, most recent first."
      />

      <AuditFilters
        actions={actions}
        targetTypes={targetTypes}
        current={currentValues}
      />

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <p className="tabular-nums">
          {result.total} {result.total === 1 ? "entry" : "entries"}
        </p>
        <p>
          Page {result.page} of {result.pageCount}
        </p>
      </div>

      {result.rows.length === 0 ? (
        <EmptyState
          icon={<ScrollText />}
          title="No matching entries"
          description="Adjust the filters to see more of the audit trail."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Action</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Target</TableHead>
                <TableHead className="text-right">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                      {row.action}
                    </code>
                  </TableCell>
                  <TableCell>
                    {row.actor ? (
                      <span className="flex items-center gap-2">
                        <Avatar
                          size="xs"
                          src={row.actor.image}
                          name={row.actor.name ?? row.actor.email}
                        />
                        <span className="truncate text-muted-foreground">
                          {row.actor.email}
                        </span>
                      </span>
                    ) : (
                      <Badge variant="outline">system</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.targetType ? (
                      <span className="whitespace-nowrap">
                        <span className="text-foreground">{row.targetType}</span>
                        {row.targetId ? (
                          <code className="ml-1.5 text-xs">{shortId(row.targetId)}</code>
                        ) : null}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right text-muted-foreground">
                    {formatDate(row.createdAt, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex justify-end">
        <AuditPagination
          page={result.page}
          pageCount={result.pageCount}
          filters={currentValues}
        />
      </div>
    </div>
  );
}
