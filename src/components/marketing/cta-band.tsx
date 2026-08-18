import Link from "next/link";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "./section";

type CtaLink = { label: string; href: string };

/** The recurring iris "call to action" band used to close marketing pages. */
export function CtaBand({
  eyebrow = "Get started",
  title,
  description,
  primary,
  secondary,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description: React.ReactNode;
  primary: CtaLink;
  secondary?: CtaLink;
  className?: string;
}) {
  return (
    <section className={cn("py-20 md:py-28", className)}>
      <Container>
        <div className="relative isolate overflow-hidden rounded-3xl bg-brand-700 px-6 py-16 text-center shadow-lg sm:px-16 dark:bg-brand-800">
          {/* Decorative radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -z-10 size-96 -translate-x-1/2 rounded-full bg-brand-400/30 blur-3xl"
          />
          <p className="eyebrow text-white/70">{eyebrow}</p>
          <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-white text-balance sm:text-4xl">
            {title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/80 text-pretty">
            {description}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={primary.href}
              className={cn(
                buttonVariants({ size: "lg" }),
                "bg-white text-brand-800 shadow-md hover:bg-white/90",
              )}
            >
              {primary.label}
            </Link>
            {secondary ? (
              <Link
                href={secondary.href}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white",
                )}
              >
                {secondary.label}
              </Link>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
