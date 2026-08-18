import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { MarketingNavbar } from "@/components/marketing/marketing-navbar";
import { MarketingFooter } from "@/components/marketing/marketing-footer";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you're looking for doesn't exist or has moved.",
};

const POPULAR: Array<[string, string]> = [
  ["Features", "/features"],
  ["Pricing", "/pricing"],
  ["Blog", "/blog"],
  ["About", "/about"],
  ["FAQ", "/faq"],
];

/**
 * Global 404. The root `not-found` catches both `notFound()` calls and any
 * unmatched URL across the app, so it carries the full marketing chrome to stay
 * on-brand and give visitors a way back in.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <MarketingNavbar />
      <main className="relative isolate flex flex-1 items-center overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center"
        >
          <div className="h-[32rem] w-[32rem] rounded-full bg-brand-400/20 blur-3xl dark:bg-brand-500/15" />
        </div>

        <div className="mx-auto w-full max-w-xl px-4 py-24 text-center sm:px-6">
          <p
            aria-hidden="true"
            className="bg-gradient-to-b from-primary to-brand-800 bg-clip-text font-display text-8xl font-semibold tracking-tight text-transparent sm:text-9xl dark:to-brand-300"
          >
            404
          </p>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-balance">
            This page took a wrong turn
          </h1>
          <p className="mx-auto mt-4 max-w-md text-muted-foreground text-pretty">
            The page you&apos;re looking for doesn&apos;t exist, moved, or never
            did. Let&apos;s get you back on track.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/" className={cn(buttonVariants({ size: "lg" }), "group")}>
              Back to home
              <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/pricing"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              View pricing
            </Link>
          </div>

          <div className="mt-12">
            <p className="eyebrow text-muted-foreground/70">Popular pages</p>
            <nav
              aria-label="Popular pages"
              className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm"
            >
              {POPULAR.map(([label, href], i) => (
                <span key={href} className="flex items-center gap-2">
                  {i > 0 ? (
                    <span aria-hidden="true" className="text-border">
                      ·
                    </span>
                  ) : null}
                  <Link
                    href={href}
                    className="rounded-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {label}
                  </Link>
                </span>
              ))}
            </nav>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
