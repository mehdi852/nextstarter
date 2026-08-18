import { cn } from "@/lib/utils";

/**
 * Social-proof logo cloud. Uses tasteful text wordmarks (no external image
 * assets, so nothing to host or optimize) rendered uniformly in a muted tone.
 */
const WORDMARKS = ["Northwind", "Acme Corp", "Globex", "Umbra", "Monarch", "Lumen"];

export function LogoCloud({
  caption = "Trusted by fast-moving teams around the world",
  className,
}: {
  caption?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-8", className)}>
      <p className="eyebrow text-muted-foreground/70">{caption}</p>
      <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 opacity-70 grayscale">
        {WORDMARKS.map((name) => (
          <span
            key={name}
            className="font-display text-lg font-semibold tracking-tight text-muted-foreground sm:text-xl"
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
