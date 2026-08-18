import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Presentational metric tile for the admin dashboard + list headers. Server
 * component (no interactivity). Optionally links to a drill-down route.
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  accent = "muted",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
  href?: string;
  accent?: "muted" | "brand" | "success" | "warning" | "destructive";
  className?: string;
}) {
  const accentClass: Record<string, string> = {
    muted: "bg-muted text-muted-foreground",
    brand: "bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300",
    success:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    warning: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    destructive: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  };

  const body = (
    <CardContent className="flex items-start gap-3 p-5">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5",
          accentClass[accent],
        )}
      >
        <Icon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
          {label}
          {href ? (
            <ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
          ) : null}
        </p>
        <p className="mt-0.5 truncate font-display text-xl font-semibold text-foreground tabular-nums">
          {value}
        </p>
        {hint ? (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    </CardContent>
  );

  if (href) {
    return (
      <Card
        className={cn(
          "group gap-0 transition-colors hover:border-brand-300 hover:bg-accent/40 dark:hover:border-brand-500/40",
          className,
        )}
      >
        <Link href={href} className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {body}
        </Link>
      </Card>
    );
  }

  return <Card className={cn("gap-0", className)}>{body}</Card>;
}
