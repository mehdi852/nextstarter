import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge class names with Tailwind-aware conflict resolution.
 *
 * `clsx` handles conditional/array/object class inputs; `twMerge` then resolves
 * conflicting Tailwind utilities so the last one wins (e.g. `px-2` + `px-4` ->
 * `px-4`). This is the single class-composition primitive used by every
 * component in the design system.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Derive up-to-two-letter initials from a name or email, for avatar fallbacks. */
export function getInitials(nameOrEmail?: string | null): string {
  if (!nameOrEmail) return "?";
  const value = nameOrEmail.trim();
  if (!value) return "?";
  const namePart = value.includes("@") ? value.split("@")[0] : value;
  const words = namePart.split(/[\s._-]+/).filter(Boolean);
  if (words.length === 0) return value[0]!.toUpperCase();
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (words[0]![0]! + words[words.length - 1]![0]!).toUpperCase();
}

/** Format an integer with locale grouping (e.g. 12345 -> "12,345"). */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

/** Format a date as e.g. "Jul 15, 2026". Accepts Date | string | number. */
export function formatDate(
  input: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(
    "en-US",
    options ?? { year: "numeric", month: "short", day: "numeric" },
  ).format(date);
}

/** A stable, dependency-free unique id (for a11y wiring when useId is overkill). */
export function uid(prefix = "id"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}
