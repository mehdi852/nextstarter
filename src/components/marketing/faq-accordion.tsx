import { ChevronDown } from "lucide-react";

export type FaqItem = { question: string; answer: React.ReactNode };

/**
 * Accessible FAQ accordion built on native `<details>`/`<summary>` — keyboard
 * operable and screen-reader friendly with zero client JS. Multiple items may
 * be open at once.
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl border">
      {items.map((item, i) => (
        <details key={i} className="group bg-card px-5 open:bg-accent/20">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left font-medium outline-none [&::-webkit-details-marker]:hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-md">
            <span className="text-pretty">{item.question}</span>
            <ChevronDown
              aria-hidden="true"
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
            />
          </summary>
          <div className="-mt-1 pb-5 pr-8 text-sm leading-relaxed text-muted-foreground text-pretty">
            {item.answer}
          </div>
        </details>
      ))}
    </div>
  );
}
