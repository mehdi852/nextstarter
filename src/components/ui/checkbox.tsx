import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

type CheckboxProps = Omit<React.ComponentProps<"input">, "type"> & {
  /** Optional inline label; when omitted, pair with a separate <Label>. */
  label?: React.ReactNode;
};

/**
 * A real, accessible `<input type="checkbox">` styled via `appearance-none`.
 * The check glyph overlays the input as a sibling so `peer-checked:` can drive
 * its visibility — no JS, works in plain form submissions.
 */
export function Checkbox({ className, label, id, ...props }: CheckboxProps) {
  const control = (
    <span className="relative inline-grid size-4.5 shrink-0 place-items-center">
      <input
        type="checkbox"
        id={id}
        className={cn(
          "peer col-start-1 row-start-1 size-full cursor-pointer appearance-none rounded-[0.3125rem] border border-input bg-background shadow-xs outline-none transition-colors checked:border-primary checked:bg-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
          className,
        )}
        {...props}
      />
      <Check
        aria-hidden="true"
        strokeWidth={3.25}
        className="pointer-events-none col-start-1 row-start-1 size-3 scale-50 text-primary-foreground opacity-0 transition-[opacity,transform] peer-checked:scale-100 peer-checked:opacity-100"
      />
    </span>
  );

  if (label === undefined) return control;

  return (
    <label
      htmlFor={id}
      className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground select-none has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
    >
      {control}
      <span>{label}</span>
    </label>
  );
}
