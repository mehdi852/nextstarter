import { cn } from "@/lib/utils";

/**
 * Compact, responsive table styled with the design tokens for use inside legal
 * documents (e.g. the cookie categories and the subprocessor list). Rendered
 * inside `Prose`, which does not target `<table>`, so it keeps its own styling.
 * Horizontally scrolls on narrow screens instead of breaking the page layout.
 */
export function LegalTable({
  headers,
  rows,
  caption,
  className,
}: {
  headers: React.ReactNode[];
  rows: React.ReactNode[][];
  caption?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "my-6 overflow-x-auto rounded-xl border scrollbar-thin",
        className,
      )}
    >
      <table className="w-full border-collapse text-left text-sm">
        {caption ? (
          <caption className="sr-only">{caption}</caption>
        ) : null}
        <thead>
          <tr className="border-b bg-muted/50">
            {headers.map((header, i) => (
              <th
                key={i}
                scope="col"
                className="whitespace-nowrap px-4 py-3 font-display text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr
              key={r}
              className="border-b last:border-0 align-top transition-colors hover:bg-muted/30"
            >
              {row.map((cell, c) => (
                <td
                  key={c}
                  className={cn(
                    "px-4 py-3 leading-6 text-foreground/90",
                    c === 0 && "font-medium text-foreground",
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
