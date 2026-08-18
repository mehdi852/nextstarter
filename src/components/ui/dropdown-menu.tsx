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

type DropdownContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  contentId: string;
};

const DropdownContext = createContext<DropdownContextValue | null>(null);

function useDropdown() {
  const ctx = use(DropdownContext);
  if (!ctx) throw new Error("DropdownMenu parts must be used within <DropdownMenu>");
  return ctx;
}

function focusItem(container: HTMLElement | null, index: number) {
  if (!container) return;
  const items = Array.from(
    container.querySelectorAll<HTMLElement>('[role="menuitem"]:not([data-disabled])'),
  );
  if (items.length === 0) return;
  const clamped = (index + items.length) % items.length;
  items[clamped]?.focus();
}

export function DropdownMenu({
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
  const contentRef = useRef<HTMLDivElement | null>(null);
  const contentId = useId();
  const prevOpen = useRef(isOpen);

  useEffect(() => {
    if (prevOpen.current && !isOpen) anchorRef.current?.focus?.();
    prevOpen.current = isOpen;
  }, [isOpen]);

  return (
    <DropdownContext
      value={{ open: isOpen, setOpen, anchorRef, contentRef, contentId }}
    >
      {children}
    </DropdownContext>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TriggerChild = ReactElement<any>;

export function DropdownMenuTrigger({
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { open, setOpen, anchorRef, contentId } = useDropdown();

  const setAnchor = (node: HTMLElement | null) => {
    anchorRef.current = node;
  };
  const onTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
    }
  };
  const shared = {
    "aria-haspopup": "menu" as const,
    "aria-expanded": open,
    "aria-controls": open ? contentId : undefined,
  };

  if (asChild && isValidElement(children)) {
    const child = children as TriggerChild;
    return (
      <span ref={setAnchor} className="inline-flex w-fit">
        {cloneElement(child, {
          ...shared,
          onKeyDown: (e: React.KeyboardEvent) => {
            child.props.onKeyDown?.(e);
            onTriggerKeyDown(e);
          },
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
      onKeyDown={onTriggerKeyDown}
      {...shared}
      {...props}
    >
      {children}
    </button>
  );
}

export function DropdownMenuContent({
  className,
  children,
  side = "bottom",
  align = "start",
  sideOffset = 6,
  ...props
}: React.ComponentProps<"div"> & {
  side?: Side;
  align?: Align;
  sideOffset?: number;
}) {
  const { open, setOpen, anchorRef, contentRef, contentId } = useDropdown();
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
    if (mounted && open) {
      const raf = requestAnimationFrame(() => focusItem(contentRef.current, 0));
      return () => cancelAnimationFrame(raf);
    }
  }, [mounted, open, contentRef]);

  if (!mounted) return null;

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const container = contentRef.current;
    if (!container) return;
    const items = Array.from(
      container.querySelectorAll<HTMLElement>('[role="menuitem"]:not([data-disabled])'),
    );
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusItem(container, index + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusItem(container, index - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusItem(container, 0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusItem(container, items.length - 1);
    } else if (e.key === "Tab") {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <Portal>
      <div
        ref={contentRef}
        id={contentId}
        role="menu"
        aria-orientation="vertical"
        tabIndex={-1}
        data-state={state}
        style={style}
        onKeyDown={onKeyDown}
        className={cn(
          "z-50 min-w-48 overflow-hidden rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg outline-none data-[state=open]:animate-scale-in data-[state=closed]:animate-scale-out",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </Portal>
  );
}

export function DropdownMenuItem({
  className,
  children,
  disabled,
  destructive,
  onSelect,
  closeOnSelect = true,
  ...props
}: Omit<React.ComponentProps<"button">, "onSelect"> & {
  disabled?: boolean;
  destructive?: boolean;
  onSelect?: (event: React.MouseEvent) => void;
  closeOnSelect?: boolean;
}) {
  const { setOpen } = useDropdown();
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      data-disabled={disabled ? "" : undefined}
      disabled={disabled}
      onClick={(e) => {
        onSelect?.(e);
        if (closeOnSelect) setOpen(false);
      }}
      className={cn(
        "flex w-full cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
        destructive &&
          "text-destructive focus:bg-destructive/10 focus:text-destructive [&_svg]:text-destructive",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function DropdownMenuLabel({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("px-2.5 py-1.5 text-xs font-medium text-muted-foreground", className)}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      role="separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

export function DropdownMenuGroup(props: React.ComponentProps<"div">) {
  return <div role="group" {...props} />;
}

export function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      className={cn("ml-auto text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    />
  );
}
