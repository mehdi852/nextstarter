"use client";

import Link from "next/link";

import { formatDate } from "@/lib/utils";
import type { AdminContactRow } from "@/lib/admin";
import {
  contactStatusBadgeVariant,
  contactStatusLabel,
} from "@/lib/validations/admin";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";

/** Contact inbox table. Rows link to the message detail view. */
export function ContactTable({ messages }: { messages: AdminContactRow[] }) {
  const columns: DataTableColumn<AdminContactRow>[] = [
    {
      id: "from",
      header: "From",
      accessor: (m) => `${m.name} ${m.email}`,
      sortable: true,
      cell: (m) => (
        <Link
          href={`/admin/contact/${m.id}`}
          className="block min-w-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <p className="truncate font-medium text-foreground hover:underline">
            {m.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">{m.email}</p>
        </Link>
      ),
    },
    {
      id: "subject",
      header: "Subject",
      accessor: (m) => m.subject ?? "",
      sortable: true,
      cell: (m) => (
        <Link
          href={`/admin/contact/${m.id}`}
          className="block max-w-xs truncate text-foreground hover:underline"
        >
          {m.subject || <span className="text-muted-foreground">(no subject)</span>}
        </Link>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessor: (m) => m.status,
      sortable: true,
      cell: (m) => (
        <Badge variant={contactStatusBadgeVariant(m.status)}>
          {contactStatusLabel(m.status)}
        </Badge>
      ),
    },
    {
      id: "createdAt",
      header: "Received",
      accessor: (m) => m.createdAt.getTime(),
      sortable: true,
      align: "right",
      cell: (m) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {formatDate(m.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={messages}
      getRowId={(m) => m.id}
      searchPlaceholder="Search by name, email, or subject…"
      pageSize={12}
      emptyState="No messages."
    />
  );
}
