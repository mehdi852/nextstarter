"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

/** `useLayoutEffect` that safely no-ops during SSR. */
export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/**
 * Keep a component mounted long enough for an exit animation to play. Returns
 * `mounted` (render while true) and `state` ("open" | "closed") to drive
 * `data-state`-based enter/exit animation classes.
 */
export function usePresence(present: boolean, exitDurationMs = 220) {
  const [mounted, setMounted] = useState(present);

  // Adjust state during render (React-sanctioned) to mount immediately on open.
  if (present && !mounted) setMounted(true);

  useEffect(() => {
    if (present || !mounted) return;
    const timer = window.setTimeout(() => setMounted(false), exitDurationMs);
    return () => window.clearTimeout(timer);
  }, [present, mounted, exitDurationMs]);

  return { mounted, state: present ? ("open" as const) : ("closed" as const) };
}

/** Lock body scroll while `active`, ref-counted so nested overlays cooperate. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const body = document.body;
    const count = Number(body.dataset.scrollLocks ?? "0");
    if (count === 0) {
      const scrollbar = window.innerWidth - document.documentElement.clientWidth;
      body.dataset.prevOverflow = body.style.overflow;
      body.dataset.prevPaddingRight = body.style.paddingRight;
      body.style.overflow = "hidden";
      if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    }
    body.dataset.scrollLocks = String(count + 1);
    return () => {
      const next = Number(body.dataset.scrollLocks ?? "1") - 1;
      body.dataset.scrollLocks = String(Math.max(0, next));
      if (next <= 0) {
        body.style.overflow = body.dataset.prevOverflow ?? "";
        body.style.paddingRight = body.dataset.prevPaddingRight ?? "";
        delete body.dataset.scrollLocks;
        delete body.dataset.prevOverflow;
        delete body.dataset.prevPaddingRight;
      }
    };
  }, [active]);
}

/** Trap focus within `ref` while active; restore focus to the opener on close. */
export function useFocusTrap<T extends HTMLElement>(
  ref: RefObject<T | null>,
  active: boolean,
) {
  useEffect(() => {
    if (!active) return;
    const node = ref.current;
    if (!node) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement,
      );

    // Move focus into the overlay on open.
    const initial = focusables()[0] ?? node;
    window.requestAnimationFrame(() => initial.focus?.());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        node.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const activeEl = document.activeElement;
      if (e.shiftKey && (activeEl === first || !node.contains(activeEl))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (activeEl === last || !node.contains(activeEl))) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      previouslyFocused?.focus?.();
    };
  }, [ref, active]);
}

/**
 * Call `handler` on a pointer event outside every ref in `refs`. Refs and the
 * handler are read through refs so the listener is attached exactly once.
 */
export function useOnClickOutside(
  handler: (event: PointerEvent) => void,
  refs: ReadonlyArray<{ readonly current: HTMLElement | null }>,
) {
  const handlerRef = useRef(handler);
  const refsRef = useRef(refs);
  // Keep the "latest" values current without re-subscribing the listener.
  useEffect(() => {
    handlerRef.current = handler;
    refsRef.current = refs;
  });

  useEffect(() => {
    const listener = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      for (const r of refsRef.current) {
        if (r.current?.contains(target)) return;
      }
      handlerRef.current(event);
    };
    document.addEventListener("pointerdown", listener, true);
    return () => document.removeEventListener("pointerdown", listener, true);
  }, []);
}

/** Invoke `handler` when Escape is pressed while `active`. */
export function useEscapeKey(handler: () => void, active: boolean) {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handlerRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active]);
}
