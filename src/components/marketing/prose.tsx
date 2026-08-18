import { cn } from "@/lib/utils";

/**
 * Long-form article typography for blog posts and content pages, styled with the
 * design tokens (no `@tailwindcss/typography` plugin needed). Wrap semantic
 * markup — `<h2>`, `<p>`, `<ul>`, `<blockquote>`, `<pre>` — and it gets the
 * "Warm ink & iris" prose treatment. Swappable target for MDX later.
 */
export function Prose({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "max-w-none text-[0.975rem] leading-7 text-foreground/90",
        // Headings
        "[&_h2]:mt-12 [&_h2]:mb-4 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground",
        "[&_h3]:mt-8 [&_h3]:mb-3 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:tracking-tight [&_h3]:text-foreground",
        // Body
        "[&_p]:my-5 [&_p]:text-pretty",
        "[&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-primary/80",
        "[&_strong]:font-semibold [&_strong]:text-foreground",
        // Lists
        "[&_ul]:my-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ul]:marker:text-muted-foreground",
        "[&_ol]:my-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_ol]:marker:text-muted-foreground",
        "[&_li]:pl-1",
        // Quote
        "[&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-5 [&_blockquote]:text-lg [&_blockquote]:font-medium [&_blockquote]:text-foreground [&_blockquote]:italic",
        // Code
        "[&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em]",
        "[&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:bg-muted/60 [&_pre]:p-4 [&_pre]:text-sm [&_pre]:leading-6",
        "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
        // Media & rules
        "[&_img]:my-6 [&_img]:rounded-xl [&_img]:border",
        "[&_hr]:my-10 [&_hr]:border-border",
        className,
      )}
      {...props}
    />
  );
}
