import type { Metadata } from "next";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

/**
 * Rendered (with HTTP 403) whenever `forbidden()` is called — i.e. the visitor
 * is authenticated but lacks the required role/permission/ownership. Enabled by
 * `experimental.authInterrupts` in `next.config.ts`.
 */
export const metadata: Metadata = { title: "Access denied" };

export default function Forbidden() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="eyebrow text-muted-foreground">Error 403</p>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-foreground">
        Access denied
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        You&apos;re signed in, but you don&apos;t have permission to view this
        page. If you think this is a mistake, contact an administrator.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/dashboard" className={cn(buttonVariants())}>
          Back to dashboard
        </Link>
        <Link href="/" className={cn(buttonVariants({ variant: "ghost" }))}>
          Go home
        </Link>
      </div>
    </main>
  );
}
