import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

/**
 * A CSS-only faux dashboard "screenshot" for the hero — no external image asset
 * to host, optimize, or keep in sync. Purely decorative; hidden from a11y tree.
 */
export function ProductPreview({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "overflow-hidden rounded-xl border bg-card shadow-xl ring-1 ring-black/5 dark:ring-white/5",
        className,
      )}
    >
      {/* Window chrome */}
      <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-3">
        <span className="size-3 rounded-full bg-red-400/80" />
        <span className="size-3 rounded-full bg-amber-400/80" />
        <span className="size-3 rounded-full bg-emerald-400/80" />
        <div className="ml-3 hidden h-6 max-w-xs flex-1 items-center rounded-md border bg-background px-3 text-[11px] text-muted-foreground sm:flex">
          app.nextstarter.dev/dashboard
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <div className="hidden w-52 shrink-0 flex-col gap-1 border-r bg-muted/20 p-4 md:flex">
          <div className="px-1 pb-3">
            <Logo size="sm" />
          </div>
          <div className="flex items-center gap-2 rounded-md bg-primary/10 px-2.5 py-2 text-primary">
            <span className="size-3.5 rounded bg-primary/70" />
            <span className="h-2 w-20 rounded-full bg-primary/40" />
          </div>
          {[16, 24, 20, 14, 22].map((w, i) => (
            <div key={i} className="flex items-center gap-2 px-2.5 py-2">
              <span className="size-3.5 rounded bg-muted-foreground/20" />
              <span
                className="h-2 rounded-full bg-muted-foreground/20"
                style={{ width: `${w * 4}px` }}
              />
            </div>
          ))}
        </div>

        {/* Main */}
        <div className="flex-1 space-y-5 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-3 w-32 rounded-full bg-foreground/80" />
              <div className="h-2 w-44 rounded-full bg-muted-foreground/25" />
            </div>
            <div className="h-8 w-24 rounded-md bg-primary" />
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 10, bar: 20 },
              { label: 14, bar: 16 },
              { label: 8, bar: 24 },
            ].map((s, i) => (
              <div key={i} className="space-y-2 rounded-lg border bg-background p-3">
                <div
                  className="h-2 rounded-full bg-muted-foreground/25"
                  style={{ width: `${s.label * 3}px` }}
                />
                <div className="h-4 w-14 rounded bg-foreground/70" />
                <div
                  className="h-1.5 rounded-full bg-brand-400/60"
                  style={{ width: `${s.bar * 3}px` }}
                />
              </div>
            ))}
          </div>

          {/* Chart */}
          <div className="rounded-lg border bg-background p-4">
            <div className="mb-3 h-2 w-24 rounded-full bg-muted-foreground/25" />
            <div className="flex h-28 items-end gap-2">
              {[40, 65, 45, 80, 55, 90, 70, 100, 60, 85, 75, 95].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-gradient-to-t from-brand-500/40 to-brand-500"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
