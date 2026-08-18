import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

/** A bordered, hairline-divided grid of icon features. Server component. */
export function FeatureGrid({
  features,
  columns = 3,
  className,
}: {
  features: Feature[];
  columns?: 2 | 3;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid gap-px overflow-hidden rounded-2xl border bg-border",
        columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2",
        className,
      )}
    >
      {features.map((f) => (
        <div
          key={f.title}
          className="bg-card p-6 transition-colors hover:bg-accent/40 sm:p-7"
        >
          <div className="flex size-11 items-center justify-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
            <f.icon className="size-5.5" aria-hidden="true" />
          </div>
          <h3 className="mt-5 font-display text-lg font-semibold tracking-tight">
            {f.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">
            {f.description}
          </p>
        </div>
      ))}
    </div>
  );
}
