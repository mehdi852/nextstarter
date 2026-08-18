"use client";

import { useRouter } from "next/navigation";

import { Pagination } from "@/components/ui/pagination";
import {
  buildAuditQuery,
  type AuditFilterValues,
} from "@/components/admin/audit-filters";

/**
 * Server-driven pagination for the audit-log viewer. Preserves the active
 * filters (passed as props from the awaited `searchParams`) and pushes a new
 * `?page=` URL; the page re-queries server-side.
 */
export function AuditPagination({
  page,
  pageCount,
  filters,
}: {
  page: number;
  pageCount: number;
  filters: AuditFilterValues;
}) {
  const router = useRouter();

  const go = (next: number) => {
    const base = buildAuditQuery(filters);
    const sep = base.includes("?") ? "&" : "?";
    router.push(next <= 1 ? base : `${base}${sep}page=${next}`);
  };

  return <Pagination page={page} pageCount={pageCount} onPageChange={go} />;
}
