"use client";

import { useEffect } from "react";

import "./globals.css";

import { logger, serializeError } from "@/lib/logger";

/**
 * Global error boundary — the last line of defense. It replaces the root layout
 * when an error is thrown there, so it must render its own `<html>`/`<body>` and
 * import global styles. It can't rely on the theme provider or web fonts (those
 * live in the root layout it's replacing), so it stays deliberately self-
 * contained and renders in the light palette.
 *
 * Next 16 passes `unstable_retry` to re-render the boundary's children; older
 * `reset` is kept as a fallback for resilience across minor versions.
 */
export default function GlobalError({
  error,
  reset,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
}) {
  useEffect(() => {
    logger.error("Global error boundary caught an error", {
      scope: "global",
      ...serializeError(error),
    });
  }, [error]);

  const retry = unstable_retry ?? reset;

  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <main className="flex flex-1 items-center justify-center px-6 py-24">
          <div className="w-full max-w-md text-center">
            <p className="eyebrow text-destructive">Error</p>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">
              Something went wrong
            </h1>
            <p className="mt-4 text-[0.975rem] leading-7 text-muted-foreground">
              A critical error interrupted the page. Trying again often fixes it.
              If it keeps happening, please get in touch.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {retry ? (
                <button
                  type="button"
                  onClick={() => retry()}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-[0.9375rem] font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Try again
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => window.location.assign("/")}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-input bg-background px-6 text-[0.9375rem] font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Back to home
              </button>
            </div>

            {error.digest ? (
              <p className="mt-8 font-mono text-xs text-muted-foreground/70">
                Reference: {error.digest}
              </p>
            ) : null}
          </div>
        </main>
      </body>
    </html>
  );
}
