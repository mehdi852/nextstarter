"use client";

import Link from "next/link";
import { CircleCheck, CircleDashed } from "lucide-react";

import { formatDate } from "@/lib/utils";
import type { AdminUserRow } from "@/lib/admin";
import {
  platformRoleBadgeVariant,
  platformRoleLabel,
  planBadgeVariant,
  userStatusBadgeVariant,
  userStatusLabel,
} from "@/lib/validations/admin";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";

/** Searchable/sortable/paginated users table. Rows link to the user detail page. */
export function UsersTable({ users }: { users: AdminUserRow[] }) {
  const columns: DataTableColumn<AdminUserRow>[] = [
    {
      id: "user",
      header: "User",
      accessor: (u) => `${u.name ?? ""} ${u.email}`,
      sortable: true,
      cell: (u) => {
        const displayName = u.name ?? u.email;
        return (
          <Link
            href={`/admin/users/${u.id}`}
            className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Avatar size="sm" src={u.image} name={displayName} />
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground hover:underline">
                {displayName}
              </p>
              <p className="truncate text-xs text-muted-foreground">{u.email}</p>
            </div>
          </Link>
        );
      },
    },
    {
      id: "role",
      header: "Role",
      accessor: (u) => u.role,
      sortable: true,
      cell: (u) => (
        <Badge variant={platformRoleBadgeVariant(u.role)}>
          {platformRoleLabel(u.role)}
        </Badge>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessor: (u) => u.status,
      sortable: true,
      cell: (u) => (
        <Badge variant={userStatusBadgeVariant(u.status)}>
          {userStatusLabel(u.status)}
        </Badge>
      ),
    },
    {
      id: "plan",
      header: "Plan",
      accessor: (u) => u.planId,
      sortable: true,
      cell: (u) => <Badge variant={planBadgeVariant(u.planId)}>{u.planId}</Badge>,
    },
    {
      id: "verified",
      header: "Verified",
      accessor: (u) => (u.emailVerified ? 1 : 0),
      sortable: true,
      align: "center",
      cell: (u) =>
        u.emailVerified ? (
          <CircleCheck className="mx-auto size-4 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <CircleDashed className="mx-auto size-4 text-muted-foreground" />
        ),
    },
    {
      id: "orgs",
      header: "Orgs",
      accessor: (u) => u.organizationCount,
      sortable: true,
      align: "right",
      cell: (u) => <span className="tabular-nums">{u.organizationCount}</span>,
    },
    {
      id: "createdAt",
      header: "Joined",
      accessor: (u) => u.createdAt.getTime(),
      sortable: true,
      align: "right",
      cell: (u) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {formatDate(u.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={users}
      getRowId={(u) => u.id}
      searchPlaceholder="Search by name or email…"
      pageSize={12}
      emptyState="No users found."
    />
  );
}
