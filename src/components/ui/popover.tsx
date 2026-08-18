"use client";

import {
  cloneElement,
  createContext,
  isValidElement,
  use,
  useEffect,
  useId,
  useRef,
  type ReactElement,
} from "react";

import { cn } from "@/lib/utils";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useEscapeKey, useOnClickOutside, usePresence } from "@/hooks/use-overlay";
import {
  useFloatingPosition,
  type Align,
  type Side,
} from "@/hooks/use-floating-position";
import { Portal } from "./portal";

type PopoverContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  contentId: string;
};

const PopoverContext = createContext<PopoverContextValue | null>(null);

function usePopover() {
  const ctx = use(PopoverContext);
  if (!ctx) throw new Error("Popover components must be used within <Popover>");
  return ctx;
}

export function Popover({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const [isOpen, setOpen] = useControllableState({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const anchorRef = useRef<HTMLElement | null>(null);
  const contentId = useId();
  const prevOpen = useRef(isOpen);

  useEffect(() => {
    if (prevOpen.current && !isOpen) anchorRef.current?.focus?.();
    prevOpen.current = isOpen;
  }, [isOpen]);

  return (
    <PopoverContext value={{ open: isOpen, setOpen, anchorRef, contentId }}>
      {children}
    </PopoverContext>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TriggerChild = ReactElement<any>;

export function PopoverTrigger({
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { open, setOpen, anchorRef, contentId } = usePopover();
  const setAnchor = (node: HTMLElement | null) => {
    anchorRef.current = node;
  };
  const shared = {
    "aria-haspopup": "dialog" as const,
    "aria-expanded": open,
    "aria-controls": open ? contentId : undefined,
  };
  if (asChild && isValidElement(children)) {
    const child = children as TriggerChild;
    return (
      <span ref={setAnchor} className="inline-flex w-fit">
        {cloneElement(child, {
          ...shared,
          onClick: (e: React.MouseEvent) => {
            child.props.onClick?.(e);
            setOpen(!open);
          },
        })}
      </span>
    );
  }
  return (
    <button
      type="button"
      ref={setAnchor}
      onClick={() => setOpen(!open)}
      {...shared}
      {...props}
    >
      {children}
    </button>
  );
}

export function PopoverContent({
  className,
  children,
  side = "bottom",
  align = "center",
  sideOffset = 8,
  ...props
}: React.ComponentProps<"div"> & {
  side?: Side;
  align?: Align;
  sideOffset?: number;
}) {
  const { open, setOpen, anchorRef, contentId } = usePopover();
  const contentRef = useRef<HTMLDivElement | null>(null);
  const { mounted, state } = usePresence(open, 150);
  const { style } = useFloatingPosition({
    anchorRef,
    floatingRef: contentRef,
    open: mounted,
    side,
    align,
    sideOffset,
  });

  useOnClickOutside(() => setOpen(false), [anchorRef, contentRef]);
  useEscapeKey(() => setOpen(false), mounted);

  useEffect(() => {
    if (mounted && open) contentRef.current?.focus();
  }, [mounted, open]);

  if (!mounted) return null;

  return (
    <Portal>
      <div
        ref={contentRef}
        id={contentId}
        role="dialog"
        tabIndex={-1}
        data-state={state}
        style={style}
        className={cn(
          "z-50 min-w-48 rounded-lg border bg-popover p-4 text-popover-foreground shadow-lg outline-none data-[state=open]:animate-scale-in data-[state=closed]:animate-scale-out",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </Portal>
  );
}
