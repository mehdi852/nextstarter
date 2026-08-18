"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  REPORT_REASON_OPTIONS,
  type ReportReasonValue,
} from "@/lib/validations/moderation";

export interface ModerationFilterValues {
  /** "open" (default) | "resolved" | "dismissed" | "all". */
  status: string;
  reason?: ReportReasonValue | "";
}

/** Build `/moderation?…` from filter values, dropping defaults + resetting page. */
export function buildModerationQuery(values: ModerationFilterValues): string {
  const params = new URLSearchParams();
  // "open" is the default view, so it is omitted from the URL.
  if (values.status && values.status !== "open") params.set("status", values.status);
  if (values.reason) params.set("reason", values.reason);
  const qs = params.toString();
  return qs ? `/moderation?${qs}` : "/moderation";
}

const STATUS_CHIPS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
  { value: "all", label: "All" },
];

/**
 * Queue filters: status as a segmented control of links + reason as a Select.
 * Initial values come from props (the server page already awaited
 * `searchParams`); changing a control pushes a new URL and the server
 * re-queries. No `useSearchParams`, so no Suspense boundary is required.
 */
export function ModerationFilters({
  current,
  counts,
}: {
  current: ModerationFilterValues;
  counts: { open: number; resolved: number; dismissed: number; all: number };
}) {
  const router = useRouter();

  const countFor = (value: string): number | undefined => {
    switch (value) {
      case "open":
        return counts.open;
      case "resolved":
        return counts.resolved;
      case "dismissed":
        return counts.dismissed;
      case "all":
        return counts.all;
      default:
        return undefined;
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <Label className="text-muted-foreground">Status</Label>
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border bg-muted/40 p-1">
          {STATUS_CHIPS.map((chip) => {
            const active = current.status === chip.value;
            const count = countFor(chip.value);
            return (
              <Link
                key={chip.value}
                href={buildModerationQuery({ status: chip.value, reason: current.reason })}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {chip.label}
                {typeof count === "number" ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-xs tabular-nums",
                      active
                        ? "bg-muted text-foreground"
                        : "bg-muted/70 text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5 sm:w-52">
        <Label htmlFor="moderation-reason" className="text-muted-foreground">
          Reason
        </Label>
        <Select
          id="moderation-reason"
          value={current.reason ?? ""}
          onChange={(e) =>
            router.push(
              buildModerationQuery({
                status: current.status,
                reason: (e.target.value || "") as ReportReasonValue | "",
              }),
            )
          }
        >
          <option value="">All reasons</option>
          {REPORT_REASON_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
