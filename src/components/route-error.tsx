"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import { logger, serializeError } from "@/lib/logger";
import { Button, buttonVariants } from "@/components/ui/button";

/**
 * Shared on-brand fallback for route-group `error.tsx` boundaries. Renders inside
 * the group's layout (so navbar/sidebar chrome stays), logs the error through the
 * structured logger, and offers retry + a route back to safety.
 *
 * Next 16 passes `unstable_retry` to re-render the boundary's children; `reset`
 * is kept as a fallback across minor versions.
 */
export function RouteError({
  error,
  reset,
  unstable_retry,
  title = "Something went wrong",
  description = "We hit an unexpected error loading this page. Trying again usually does the trick.",
  homeHref = "/",
  homeLabel = "Back to home",
  scope,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
  title?: string;
  description?: string;
  homeHref?: string;
  homeLabel?: string;
  scope?: string;
}) {
  useEffect(() => {
    logger.error("Route error boundary caught an error", {
      ...(scope ? { scope } : {}),
      ...serializeError(error),
    });
  }, [error, scope]);

  const retry = unstable_retry ?? reset;

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
      <span className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight text-balance">
        {title}
      </h1>
      <p className="mt-4 max-w-md text-muted-foreground text-pretty">{description}</p>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {retry ? (
          <Button size="lg" onClick={() => retry()}>
            Try again
          </Button>
        ) : null}
        <Link
          href={homeHref}
          className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
        >
          {homeLabel}
        </Link>
      </div>

      {error.digest ? (
        <p className="mt-8 font-mono text-xs text-muted-foreground/70">
          Reference: {error.digest}
        </p>
      ) : null}
    </div>
  );
}
