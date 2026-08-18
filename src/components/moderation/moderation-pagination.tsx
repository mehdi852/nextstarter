"use client";

import { useRouter } from "next/navigation";

import { Pagination } from "@/components/ui/pagination";
import {
  buildModerationQuery,
  type ModerationFilterValues,
} from "@/components/moderation/moderation-filters";

/**
 * Server-driven pagination for the moderation queue. Preserves the active
 * filters (passed as props from the awaited `searchParams`) and pushes a new
 * `?page=` URL; the page re-queries server-side.
 */
export function ModerationPagination({
  page,
  pageCount,
  filters,
}: {
  page: number;
  pageCount: number;
  filters: ModerationFilterValues;
}) {
  const router = useRouter();

  const go = (next: number) => {
    const base = buildModerationQuery(filters);
    const sep = base.includes("?") ? "&" : "?";
    router.push(next <= 1 ? base : `${base}${sep}page=${next}`);
  };

  return <Pagination page={page} pageCount={pageCount} onPageChange={go} />;
}
