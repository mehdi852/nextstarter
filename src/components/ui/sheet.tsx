"use client";

import {
  cloneElement,
  createContext,
  isValidElement,
  use,
  useId,
  useRef,
  type ReactElement,
} from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useControllableState } from "@/hooks/use-controllable-state";
import {
  useEscapeKey,
  useFocusTrap,
  usePresence,
  useScrollLock,
} from "@/hooks/use-overlay";
import { Portal } from "./portal";

type Side = "top" | "right" | "bottom" | "left";

const SIDES: Record<Side, { position: string; enter: string; exit: string }> = {
  right: {
    position: "inset-y-0 right-0 h-full w-full max-w-sm border-l",
    enter: "animate-slide-in-right",
    exit: "animate-slide-out-right",
  },
  left: {
    position: "inset-y-0 left-0 h-full w-full max-w-sm border-r",
    enter: "animate-slide-in-left",
    exit: "animate-slide-out-left",
  },
  top: {
    position: "inset-x-0 top-0 max-h-[85vh] w-full border-b",
    enter: "animate-slide-in-down",
    exit: "animate-slide-out-down",
  },
  bottom: {
    position: "inset-x-0 bottom-0 max-h-[85vh] w-full rounded-t-xl border-t",
    enter: "animate-slide-in-up",
    exit: "animate-slide-out-up",
  },
};

type SheetContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  titleId: string;
  descriptionId: string;
};

const SheetContext = createContext<SheetContextValue | null>(null);

function useSheet() {
  const ctx = use(SheetContext);
  if (!ctx) throw new Error("Sheet components must be used within <Sheet>");
  return ctx;
}

export function Sheet({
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
  const titleId = useId();
  const descriptionId = useId();
  return (
    <SheetContext value={{ open: isOpen, setOpen, titleId, descriptionId }}>
      {children}
    </SheetContext>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TriggerChild = ReactElement<any>;

export function SheetTrigger({
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { setOpen } = useSheet();
  if (asChild && isValidElement(children)) {
    const child = children as TriggerChild;
    return cloneElement(child, {
      onClick: (e: React.MouseEvent) => {
        child.props.onClick?.(e);
        setOpen(true);
      },
    });
  }
  return (
    <button type="button" onClick={() => setOpen(true)} {...props}>
      {children}
    </button>
  );
}

export function SheetContent({
  className,
  children,
  side = "right",
  showClose = true,
  ...props
}: React.ComponentProps<"div"> & { side?: Side; showClose?: boolean }) {
  const { open, setOpen, titleId, descriptionId } = useSheet();
  const contentRef = useRef<HTMLDivElement | null>(null);
  const { mounted, state } = usePresence(open, 220);
  const config = SIDES[side];

  useScrollLock(mounted);
  useFocusTrap(contentRef, mounted);
  useEscapeKey(() => setOpen(false), mounted);

  if (!mounted) return null;

  return (
    <Portal>
      <div
        aria-hidden="true"
        data-state={state}
        onClick={() => setOpen(false)}
        className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-[2px] data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out"
      />
      <div
        ref={contentRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        data-state={state}
        tabIndex={-1}
        className={cn(
          "fixed z-50 flex flex-col gap-4 overflow-y-auto bg-card p-6 text-card-foreground shadow-xl outline-none",
          config.position,
          state === "open" ? config.enter : config.exit,
          className,
        )}
        {...props}
      >
        {children}
        {showClose ? (
          <SheetClose className="absolute right-4 top-4 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <X className="size-4" />
            <span className="sr-only">Close</span>
          </SheetClose>
        ) : null}
      </div>
    </Portal>
  );
}

export function SheetClose({
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { setOpen } = useSheet();
  if (asChild && isValidElement(children)) {
    const child = children as TriggerChild;
    return cloneElement(child, {
      onClick: (e: React.MouseEvent) => {
        child.props.onClick?.(e);
        setOpen(false);
      },
    });
  }
  return (
    <button type="button" onClick={() => setOpen(false)} {...props}>
      {children}
    </button>
  );
}

export function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1.5", className)} {...props} />;
}

export function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mt-auto flex flex-col gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

export function SheetTitle({ className, ...props }: React.ComponentProps<"h2">) {
  const { titleId } = useSheet();
  return (
    <h2
      id={titleId}
      className={cn("font-display text-lg font-semibold tracking-tight", className)}
      {...props}
    />
  );
}

export function SheetDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  const { descriptionId } = useSheet();
  return (
    <p
      id={descriptionId}
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}
