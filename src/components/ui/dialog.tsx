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

type DialogContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  titleId: string;
  descriptionId: string;
};

const DialogContext = createContext<DialogContextValue | null>(null);

function useDialog() {
  const ctx = use(DialogContext);
  if (!ctx) throw new Error("Dialog components must be used within <Dialog>");
  return ctx;
}

export function Dialog({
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
    <DialogContext value={{ open: isOpen, setOpen, titleId, descriptionId }}>
      {children}
    </DialogContext>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TriggerChild = ReactElement<any>;

export function DialogTrigger({
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { setOpen } = useDialog();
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

export function DialogContent({
  className,
  children,
  showClose = true,
  overlayClassName,
  ...props
}: React.ComponentProps<"div"> & {
  showClose?: boolean;
  overlayClassName?: string;
}) {
  const { open, setOpen, titleId, descriptionId } = useDialog();
  const contentRef = useRef<HTMLDivElement | null>(null);
  const { mounted, state } = usePresence(open, 200);

  useScrollLock(mounted);
  useFocusTrap(contentRef, mounted);
  useEscapeKey(() => setOpen(false), mounted);

  if (!mounted) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6">
        <div
          aria-hidden="true"
          data-state={state}
          onClick={() => setOpen(false)}
          className={cn(
            "fixed inset-0 bg-zinc-950/50 backdrop-blur-[2px] data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out",
            overlayClassName,
          )}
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
            "relative z-10 my-auto grid w-full max-w-lg gap-4 rounded-xl border bg-card p-6 text-card-foreground shadow-xl outline-none data-[state=open]:animate-scale-in data-[state=closed]:animate-scale-out",
            className,
          )}
          {...props}
        >
          {children}
          {showClose ? (
            <DialogClose className="absolute right-4 top-4 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
              <X className="size-4" />
              <span className="sr-only">Close</span>
            </DialogClose>
          ) : null}
        </div>
      </div>
    </Portal>
  );
}

export function DialogClose({
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { setOpen } = useDialog();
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

export function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-1.5 text-left", className)}
      {...props}
    />
  );
}

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

export function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  const { titleId } = useDialog();
  return (
    <h2
      id={titleId}
      className={cn(
        "font-display text-lg font-semibold leading-none tracking-tight",
        className,
      )}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  const { descriptionId } = useDialog();
  return (
    <p
      id={descriptionId}
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}
