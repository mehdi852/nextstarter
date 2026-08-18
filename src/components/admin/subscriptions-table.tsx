"use client";

import Link from "next/link";
import { Building2, UserRound } from "lucide-react";

import { formatDate } from "@/lib/utils";
import { formatUSD } from "@/lib/plans";
import type { AdminSubscriptionRow } from "@/lib/admin";
import {
  planBadgeVariant,
  subscriptionStatusBadgeVariant,
  subscriptionStatusLabel,
} from "@/lib/validations/admin";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";

function intervalLabel(interval: string | null): string {
  if (interval === "MONTH") return "Monthly";
  if (interval === "YEAR") return "Annual";
  return "—";
}

/** All subscriptions joined to their owner, with per-row MRR. */
export function SubscriptionsTable({
  subscriptions,
}: {
  subscriptions: AdminSubscriptionRow[];
}) {
  const columns: DataTableColumn<AdminSubscriptionRow>[] = [
    {
      id: "owner",
      header: "Owner",
      accessor: (s) => s.ownerLabel,
      sortable: true,
      cell: (s) => {
        const Icon = s.ownerType === "organization" ? Building2 : UserRound;
        const href =
          s.ownerType === "user"
            ? `/admin/users/${s.ownerId}`
            : s.ownerType === "organization"
              ? `/admin/organizations/${s.ownerId}`
              : null;
        const inner = (
          <span className="flex items-center gap-2">
            <Icon className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate font-medium text-foreground">
              {s.ownerLabel}
            </span>
          </span>
        );
        return href ? (
          <Link
            href={href}
            className="rounded-md outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {inner}
          </Link>
        ) : (
          inner
        );
      },
    },
    {
      id: "plan",
      header: "Plan",
      accessor: (s) => s.plan,
      sortable: true,
      cell: (s) => <Badge variant={planBadgeVariant(s.plan)}>{s.plan}</Badge>,
    },
    {
      id: "status",
      header: "Status",
      accessor: (s) => s.status,
      sortable: true,
      cell: (s) => (
        <Badge variant={subscriptionStatusBadgeVariant(s.status)}>
          {subscriptionStatusLabel(s.status)}
        </Badge>
      ),
    },
    {
      id: "interval",
      header: "Billing",
      accessor: (s) => s.interval ?? "",
      cell: (s) => (
        <span className="text-muted-foreground">{intervalLabel(s.interval)}</span>
      ),
    },
    {
      id: "mrr",
      header: "MRR",
      accessor: (s) => s.mrrUsd,
      sortable: true,
      align: "right",
      cell: (s) => (
        <span className="tabular-nums font-medium">
          {s.mrrUsd > 0 ? formatUSD(s.mrrUsd) : "—"}
        </span>
      ),
    },
    {
      id: "renews",
      header: "Renews",
      accessor: (s) => s.currentPeriodEnd?.getTime() ?? 0,
      sortable: true,
      align: "right",
      cell: (s) =>
        s.currentPeriodEnd ? (
          <span className="whitespace-nowrap text-muted-foreground">
            {s.cancelAtPeriodEnd ? "Cancels " : ""}
            {formatDate(s.currentPeriodEnd)}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={subscriptions}
      getRowId={(s) => s.id}
      searchPlaceholder="Search by owner…"
      pageSize={12}
      emptyState="No subscriptions yet."
    />
  );
}
