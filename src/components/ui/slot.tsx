"use client";

import { cloneElement, isValidElement, type Ref } from "react";

import { cn } from "@/lib/utils";

type PossibleRef<T> =
  | ((node: T | null) => void)
  | { current: T | null }
  | null
  | undefined;

/** Compose multiple refs (callback or object) into one ref callback. */
export function composeRefs<T>(...refs: Array<PossibleRef<T>>) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") ref(node);
      else (ref as { current: T | null }).current = node;
    }
  };
}

const mergeRefs = composeRefs;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyProps = Record<string, any>;

/**
 * Minimal `asChild` implementation (Radix-Slot-free). Merges the slot's props
 * onto its single child element: className is merged with `cn`, `on*` handlers
 * are composed (both run), and refs are merged. The child's own props win for
 * everything else, so structural attributes like `href` are preserved.
 */
export function Slot({
  children,
  ...slotProps
}: AnyProps & { children?: React.ReactNode }) {
  if (!isValidElement(children)) return null;
  const child = children as React.ReactElement<AnyProps>;
  const childProps: AnyProps = child.props ?? {};

  const merged: AnyProps = { ...slotProps, ...childProps };
  merged.className = cn(slotProps.className, childProps.className);

  for (const key of Object.keys(slotProps)) {
    if (/^on[A-Z]/.test(key) && typeof slotProps[key] === "function") {
      const childHandler = childProps[key];
      const slotHandler = slotProps[key];
      merged[key] =
        typeof childHandler === "function"
          ? (...args: unknown[]) => {
              slotHandler(...args);
              childHandler(...args);
            }
          : slotHandler;
    }
  }

  const childRef = childProps.ref ?? (child as { ref?: Ref<unknown> }).ref;
  if (slotProps.ref || childRef) {
    merged.ref = mergeRefs(slotProps.ref, childRef);
  }

  return cloneElement(child, merged);
}
