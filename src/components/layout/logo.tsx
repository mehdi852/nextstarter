import { cn } from "@/lib/utils";

const MARK_SIZE = {
  sm: "size-6 rounded-[7px]",
  default: "size-7 rounded-lg",
  lg: "size-9 rounded-xl",
} as const;

const TEXT_SIZE = {
  sm: "text-sm",
  default: "text-base",
  lg: "text-xl",
} as const;

/**
 * Brand lockup: an iris tile carrying a 4-point "star" mark (a nod to
 * *Starter*) plus the wordmark. Presentational only — wrap in a Link at usage.
 */
export function Logo({
  size = "default",
  showWordmark = true,
  className,
}: {
  size?: keyof typeof MARK_SIZE;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center bg-primary text-primary-foreground shadow-sm",
          MARK_SIZE[size],
        )}
      >
        <svg
          viewBox="0 0 32 32"
          className="size-[62%]"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M16 3c1.1 8.2 4.7 11.8 12.9 12.9C20.7 17 17.1 20.6 16 28.8 14.9 20.6 11.3 17 3.1 15.9 11.3 14.8 14.9 11.2 16 3Z"
            fill="currentColor"
          />
        </svg>
      </span>
      {showWordmark ? (
        <span
          className={cn(
            "font-display font-semibold tracking-tight text-foreground",
            TEXT_SIZE[size],
          )}
        >
          Next<span className="text-primary">Starter</span>
        </span>
      ) : null}
    </span>
  );
}
