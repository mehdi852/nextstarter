import { cn } from "@/lib/utils";

type SwitchProps = Omit<React.ComponentProps<"input">, "type"> & {
  label?: React.ReactNode;
};

/**
 * Toggle switch backed by a real `<input type="checkbox" role="switch">`.
 * Track + thumb overlay the visually-hidden input as siblings so `peer-checked:`
 * animates the thumb — accessible and form-submittable without JS.
 */
export function Switch({ className, label, id, ...props }: SwitchProps) {
  const control = (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <input
        type="checkbox"
        role="switch"
        id={id}
        className="peer sr-only"
        {...props}
      />
      <span className="h-5.5 w-9.5 rounded-full bg-input shadow-inner ring-offset-background transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-disabled:opacity-50" />
      <span className="pointer-events-none absolute left-0.5 top-0.5 size-4.5 rounded-full bg-white shadow-sm transition-transform duration-200 peer-checked:translate-x-4 peer-disabled:opacity-70" />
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
