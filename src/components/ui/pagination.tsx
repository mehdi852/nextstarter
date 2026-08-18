"use client";

import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";

/**
 * Compute the visible page range with leading/trailing ellipses.
 * Returns an array of page numbers and "ellipsis" markers.
 */
export function getPaginationRange(
  page: number,
  pageCount: number,
  siblingCount = 1,
): Array<number | "ellipsis"> {
  const totalNumbers = siblingCount * 2 + 5;
  if (pageCount <= totalNumbers) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }

  const left = Math.max(page - siblingCount, 1);
  const right = Math.min(page + siblingCount, pageCount);
  const showLeftEllipsis = left > 2;
  const showRightEllipsis = right < pageCount - 1;

  const range: Array<number | "ellipsis"> = [1];
  if (showLeftEllipsis) range.push("ellipsis");
  for (let i = left; i <= right; i++) {
    if (i !== 1 && i !== pageCount) range.push(i);
  }
  if (showRightEllipsis) range.push("ellipsis");
  range.push(pageCount);
  return range;
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  siblingCount = 1,
  className,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const range = getPaginationRange(page, pageCount, siblingCount);

  return (
    <nav
      role="navigation"
      aria-label="Pagination"
      className={cn("flex items-center gap-1", className)}
    >
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
      >
        <ChevronLeft className="size-4" />
      </button>

      {range.map((item, index) =>
        item === "ellipsis" ? (
          <span
            key={`ellipsis-${index}`}
            aria-hidden="true"
            className="flex size-8 items-center justify-center text-muted-foreground"
          >
            <Ellipsis className="size-4" />
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-current={item === page ? "page" : undefined}
            onClick={() => onPageChange(item)}
            className={cn(
              buttonVariants({
                variant: item === page ? "default" : "ghost",
                size: "icon-sm",
              }),
              "text-sm font-medium tabular-nums",
            )}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        aria-label="Next page"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
        className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}
