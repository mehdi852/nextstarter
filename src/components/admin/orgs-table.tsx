"use client";

import Link from "next/link";

import { formatDate } from "@/lib/utils";
import type { AdminOrgRow } from "@/lib/admin";
import {
  planBadgeVariant,
  subscriptionStatusBadgeVariant,
  subscriptionStatusLabel,
} from "@/lib/validations/admin";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";

/** Searchable/sortable/paginated organizations table. Rows link to org detail. */
export function OrgsTable({ organizations }: { organizations: AdminOrgRow[] }) {
  const columns: DataTableColumn<AdminOrgRow>[] = [
    {
      id: "org",
      header: "Organization",
      accessor: (o) => `${o.name} ${o.slug}`,
      sortable: true,
      cell: (o) => (
        <Link
          href={`/admin/organizations/${o.id}`}
          className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar size="sm" src={o.image} name={o.name} />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground hover:underline">
              {o.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">/{o.slug}</p>
          </div>
        </Link>
      ),
    },
    {
      id: "owner",
      header: "Owner",
      accessor: (o) => o.ownerEmail ?? "",
      sortable: true,
      cell: (o) => (
        <span className="truncate text-muted-foreground">
          {o.ownerEmail ?? "—"}
        </span>
      ),
    },
    {
      id: "members",
      header: "Members",
      accessor: (o) => o.memberCount,
      sortable: true,
      align: "right",
      cell: (o) => <span className="tabular-nums">{o.memberCount}</span>,
    },
    {
      id: "plan",
      header: "Plan",
      accessor: (o) => o.planId,
      sortable: true,
      cell: (o) => <Badge variant={planBadgeVariant(o.planId)}>{o.planId}</Badge>,
    },
    {
      id: "subscription",
      header: "Subscription",
      accessor: (o) => o.subscriptionStatus ?? "",
      sortable: true,
      cell: (o) =>
        o.subscriptionStatus ? (
          <Badge variant={subscriptionStatusBadgeVariant(o.subscriptionStatus)}>
            {subscriptionStatusLabel(o.subscriptionStatus)}
          </Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: "createdAt",
      header: "Created",
      accessor: (o) => o.createdAt.getTime(),
      sortable: true,
      align: "right",
      cell: (o) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {formatDate(o.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={organizations}
      getRowId={(o) => o.id}
      searchPlaceholder="Search by name or slug…"
      pageSize={12}
      emptyState="No organizations found."
    />
  );
}
