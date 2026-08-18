import type { Metadata } from "next";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

/**
 * Rendered (with HTTP 401) whenever `unauthorized()` is called — i.e. the
 * request has no valid session. Enabled by `experimental.authInterrupts` in
 * `next.config.ts`.
 */
export const metadata: Metadata = { title: "Sign in required" };

export default function Unauthorized() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="eyebrow text-muted-foreground">Error 401</p>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-foreground">
        Sign in required
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        You need to be signed in to access this page.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/sign-in" className={cn(buttonVariants())}>
          Sign in
        </Link>
        <Link href="/" className={cn(buttonVariants({ variant: "ghost" }))}>
          Go home
        </Link>
      </div>
    </main>
  );
}
