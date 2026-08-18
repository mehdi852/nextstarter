import Link from "next/link";

import { cn } from "@/lib/utils";

export interface StatusFilterOption {
  /** Query value; empty string means "all" (no param). */
  value: string;
  label: string;
  count?: number;
}

/**
 * Segmented filter rendered as links that set a `?<paramName>=` query param —
 * read back server-side via awaited `searchParams`. Progressive-enhancement
 * friendly (plain anchors; client router handles the transition). Used by the
 * contact inbox + moderation queue (and reusable by Phase 12/13).
 */
export function StatusFilter({
  basePath,
  paramName = "status",
  options,
  current,
}: {
  basePath: string;
  paramName?: string;
  options: StatusFilterOption[];
  current: string;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border bg-muted/40 p-1">
      {options.map((option) => {
        const active = option.value === current;
        const href = option.value
          ? `${basePath}?${paramName}=${encodeURIComponent(option.value)}`
          : basePath;
        return (
          <Link
            key={option.value || "all"}
            href={href}
            aria-current={active ? "true" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
            {typeof option.count === "number" ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-xs tabular-nums",
                  active ? "bg-muted text-foreground" : "bg-muted/70 text-muted-foreground",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
