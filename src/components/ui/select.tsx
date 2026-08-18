import { ChevronsUpDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Styled native `<select>`. Native is intentional here: it is fully accessible,
 * keyboard-operable, and works inside plain `<form>` submissions. For rich,
 * non-form menus use `DropdownMenu` instead.
 */
export function Select({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        className={cn(
          "h-9.5 w-full appearance-none rounded-md border border-input bg-background py-1 pl-3 pr-9 text-sm text-foreground shadow-xs outline-none transition-[color,box-shadow,border-color] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/25",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronsUpDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
