import { Spinner } from "@/components/ui/spinner";

/**
 * Shared fallback for route-group `loading.tsx` files. A centered spinner with an
 * accessible live-region label, shown while a segment streams in.
 */
export function RouteLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] w-full flex-col items-center justify-center gap-3 px-4 py-24 text-muted-foreground"
    >
      <Spinner className="size-6" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
