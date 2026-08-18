"use client";

import { createContext, use, useId } from "react";

import { cn } from "@/lib/utils";
import { useControllableState } from "@/hooks/use-controllable-state";

type RadioGroupContextValue = {
  name: string;
  value: string | undefined;
  setValue: (value: string) => void;
  disabled?: boolean;
};

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export function RadioGroup({
  className,
  name,
  value,
  defaultValue,
  onValueChange,
  disabled,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "onChange"> & {
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}) {
  const generatedName = useId();
  const [current, setValue] = useControllableState<string | undefined>({
    value,
    defaultValue,
    onChange: (v) => v !== undefined && onValueChange?.(v),
  });

  return (
    <RadioGroupContext
      value={{ name: name ?? generatedName, value: current, setValue, disabled }}
    >
      <div role="radiogroup" className={cn("grid gap-2.5", className)} {...props}>
        {children}
      </div>
    </RadioGroupContext>
  );
}

export function Radio({
  className,
  value,
  label,
  id,
  disabled,
  ...props
}: Omit<React.ComponentProps<"input">, "type" | "value" | "onChange"> & {
  value: string;
  label?: React.ReactNode;
}) {
  const ctx = use(RadioGroupContext);
  if (!ctx) throw new Error("<Radio> must be used within <RadioGroup>");
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const isDisabled = disabled || ctx.disabled;

  const control = (
    <span className="relative inline-grid size-4.5 shrink-0 place-items-center">
      <input
        type="radio"
        id={inputId}
        name={ctx.name}
        value={value}
        checked={ctx.value === value}
        disabled={isDisabled}
        onChange={() => ctx.setValue(value)}
        className={cn(
          "peer col-start-1 row-start-1 size-full cursor-pointer appearance-none rounded-full border border-input bg-background shadow-xs outline-none transition-colors checked:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
      <span className="pointer-events-none col-start-1 row-start-1 size-2 scale-0 rounded-full bg-primary opacity-0 transition-[opacity,transform] peer-checked:scale-100 peer-checked:opacity-100" />
    </span>
  );

  if (label === undefined) return control;

  return (
    <label
      htmlFor={inputId}
      className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground select-none has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
    >
      {control}
      <span>{label}</span>
    </label>
  );
}
