"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";

import { cn, uid } from "@/lib/utils";
import { usePresence } from "@/hooks/use-overlay";
import { Portal } from "./portal";

export type ToastVariant = "default" | "success" | "error" | "warning" | "info";

export type ToastData = {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant: ToastVariant;
  duration: number;
  action?: { label: string; onClick: () => void };
  dismissible: boolean;
};

type ToastInput = Partial<Omit<ToastData, "id" | "variant">> & {
  title?: React.ReactNode;
};

const DEFAULT_DURATION = 4500;
const LIMIT = 4;

// ---- Store (observer pattern so `toast()` works from anywhere) --------------

let store: ToastData[] = [];
const listeners = new Set<(toasts: ToastData[]) => void>();

function emit() {
  for (const listener of listeners) listener(store);
}

function subscribe(listener: (toasts: ToastData[]) => void) {
  listeners.add(listener);
  listener(store);
  return () => {
    listeners.delete(listener);
  };
}

function add(input: ToastInput, variant: ToastVariant): string {
  const id = uid("toast");
  const toast: ToastData = {
    id,
    variant,
    duration: input.duration ?? DEFAULT_DURATION,
    dismissible: input.dismissible ?? true,
    title: input.title,
    description: input.description,
    action: input.action,
  };
  store = [toast, ...store].slice(0, LIMIT);
  emit();
  return id;
}

function dismiss(id: string) {
  store = store.filter((t) => t.id !== id);
  emit();
}

type ToastFn = ((message: React.ReactNode, options?: ToastInput) => string) & {
  success: (message: React.ReactNode, options?: ToastInput) => string;
  error: (message: React.ReactNode, options?: ToastInput) => string;
  warning: (message: React.ReactNode, options?: ToastInput) => string;
  info: (message: React.ReactNode, options?: ToastInput) => string;
  message: (message: React.ReactNode, options?: ToastInput) => string;
  dismiss: (id: string) => void;
};

/** Imperative toast API (Sonner-style). Call `toast("Saved")` from anywhere. */
export const toast: ToastFn = Object.assign(
  (message: React.ReactNode, options?: ToastInput) =>
    add({ ...options, title: message }, "default"),
  {
    success: (message: React.ReactNode, options?: ToastInput) =>
      add({ ...options, title: message }, "success"),
    error: (message: React.ReactNode, options?: ToastInput) =>
      add({ ...options, title: message }, "error"),
    warning: (message: React.ReactNode, options?: ToastInput) =>
      add({ ...options, title: message }, "warning"),
    info: (message: React.ReactNode, options?: ToastInput) =>
      add({ ...options, title: message }, "info"),
    message: (message: React.ReactNode, options?: ToastInput) =>
      add({ ...options, title: message }, "default"),
    dismiss,
  },
);

// ---- Rendering --------------------------------------------------------------

const VARIANT_ICON: Record<ToastVariant, React.ReactNode | null> = {
  default: null,
  success: <CircleCheck className="size-5 text-emerald-500" />,
  error: <CircleAlert className="size-5 text-red-500" />,
  warning: <TriangleAlert className="size-5 text-amber-500" />,
  info: <Info className="size-5 text-sky-500" />,
};

const POSITIONS: Record<string, string> = {
  "top-left": "top-0 left-0 items-start",
  "top-center": "top-0 left-1/2 -translate-x-1/2 items-center",
  "top-right": "top-0 right-0 items-end",
  "bottom-left": "bottom-0 left-0 items-start",
  "bottom-center": "bottom-0 left-1/2 -translate-x-1/2 items-center",
  "bottom-right": "bottom-0 right-0 items-end",
};

export type ToasterPosition = keyof typeof POSITIONS;

function ToastItem({ data }: { data: ToastData }) {
  const [open, setOpen] = useState(true);
  const { mounted, state } = usePresence(open, 180);
  const remaining = useRef(data.duration);
  const startedAt = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const startTimer = () => {
    if (data.duration === Infinity) return;
    startedAt.current = Date.now();
    timer.current = window.setTimeout(() => setOpen(false), remaining.current);
  };
  const pauseTimer = () => {
    window.clearTimeout(timer.current);
    remaining.current -= Date.now() - startedAt.current;
  };

  useEffect(() => {
    startTimer();
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Remove from the store once the exit animation has finished.
  useEffect(() => {
    if (!mounted) dismiss(data.id);
  }, [mounted, data.id]);

  if (!mounted) return null;

  const icon = VARIANT_ICON[data.variant];

  return (
    <div
      role={data.variant === "error" ? "alert" : "status"}
      data-state={state}
      onMouseEnter={pauseTimer}
      onMouseLeave={startTimer}
      className={cn(
        "pointer-events-auto flex w-full items-start gap-3 rounded-lg border bg-popover p-4 text-sm text-popover-foreground shadow-lg",
        "data-[state=open]:animate-toast-in data-[state=closed]:animate-toast-out",
      )}
    >
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <div className="min-w-0 flex-1">
        {data.title ? (
          <p className="font-medium leading-snug text-foreground">{data.title}</p>
        ) : null}
        {data.description ? (
          <p className="mt-0.5 text-sm text-muted-foreground">{data.description}</p>
        ) : null}
      </div>
      {data.action ? (
        <button
          type="button"
          onClick={() => {
            data.action?.onClick();
            setOpen(false);
          }}
          className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-accent"
        >
          {data.action.label}
        </button>
      ) : null}
      {data.dismissible ? (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => setOpen(false)}
          className="-mr-1 -mt-1 shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

export function Toaster({
  position = "bottom-right",
}: {
  position?: ToasterPosition;
}) {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  useEffect(() => subscribe(setToasts), []);
  const isTop = position.startsWith("top");

  return (
    <Portal>
      <div
        aria-live="polite"
        aria-relevant="additions"
        className={cn(
          "pointer-events-none fixed z-[100] flex max-h-screen w-full flex-col gap-2.5 p-4 sm:max-w-sm",
          POSITIONS[position],
          isTop ? "flex-col" : "flex-col-reverse",
        )}
      >
        {toasts.map((data) => (
          <ToastItem key={data.id} data={data} />
        ))}
      </div>
    </Portal>
  );
}
