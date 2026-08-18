"use client";

import { useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { useEscapeKey, usePresence } from "@/hooks/use-overlay";
import {
  useFloatingPosition,
  type Align,
  type Side,
} from "@/hooks/use-floating-position";
import { Portal } from "./portal";

/**
 * Lightweight tooltip (Radix-free). The trigger is wrapped in an inline anchor
 * span — robust across any child without relying on ref forwarding. Shows on
 * hover (after a delay) and on keyboard focus; hides on leave, blur, or Escape.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  align = "center",
  delay = 250,
  className,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: Side;
  align?: Align;
  delay?: number;
  className?: string;
}) {
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const floatingRef = useRef<HTMLDivElement | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const id = useId();

  const { mounted, state } = usePresence(open, 150);
  const { style } = useFloatingPosition({
    anchorRef,
    floatingRef,
    open: mounted,
    side,
    align,
    sideOffset: 6,
  });
  useEscapeKey(() => setOpen(false), open);

  const show = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(true), delay);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setOpen(false);
  };

  return (
    <>
      <span
        ref={anchorRef}
        className="inline-flex w-fit"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={() => setOpen(true)}
        onBlur={hide}
        aria-describedby={open ? id : undefined}
      >
        {children}
      </span>
      {mounted && content ? (
        <Portal>
          <div
            ref={floatingRef}
            role="tooltip"
            id={id}
            data-state={state}
            style={style}
            className={cn(
              "z-50 max-w-xs origin-[var(--transform-origin,center)] rounded-md bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-md",
              "data-[state=open]:animate-scale-in data-[state=closed]:animate-scale-out",
              className,
            )}
          >
            {content}
          </div>
        </Portal>
      ) : null}
    </>
  );
}
