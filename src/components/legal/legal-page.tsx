import Link from "next/link";
import { Info, Mail } from "lucide-react";

import { cn, formatDate } from "@/lib/utils";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/marketing/section";
import { Prose } from "@/components/marketing/prose";
import { LegalBlocks, type LegalBlock } from "./legal-body";

/**
 * One numbered section of a legal document. `blocks` are rendered inside the
 * shared `Prose` wrapper. The `id` anchors the section and is linked from the
 * table of contents.
 */
export type LegalSection = {
  id: string;
  title: string;
  blocks: LegalBlock[];
};

/** Anchor-link table of contents. Pure links — no client JS, works when static. */
function LegalToc({ sections }: { sections: LegalSection[] }) {
  const items = sections.map((s, i) => (
    <li key={s.id}>
      <a
        href={`#${s.id}`}
        className="block rounded-md py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <span className="tabular-nums text-muted-foreground/60">{i + 1}.</span>{" "}
        {s.title}
      </a>
    </li>
  ));

  return (
    <>
      {/* Mobile: collapsible disclosure (native, no JS) */}
      <details className="group rounded-lg border bg-muted/30 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium select-none">
          On this page
          <span className="text-muted-foreground transition-transform group-open:rotate-180">
            {/* chevron */}
            <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
              <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </summary>
        <nav aria-label="Table of contents" className="border-t px-2 pb-2 pt-1">
          <ul>{items}</ul>
        </nav>
      </details>

      {/* Desktop: sticky sidebar */}
      <nav
        aria-label="Table of contents"
        className="hidden lg:block lg:sticky lg:top-24 lg:self-start"
      >
        <p className="eyebrow text-muted-foreground/70">On this page</p>
        <ul className="mt-3 border-l">
          {sections.map((s, i) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="-ml-px block border-l border-transparent py-1.5 pl-4 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
              >
                <span className="tabular-nums text-muted-foreground/60">
                  {i + 1}.
                </span>{" "}
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

/** Closing "get in touch" block shared by every legal document. */
function LegalContact({ email }: { email: string }) {
  return (
    <div className="mt-14 flex flex-col gap-4 rounded-2xl border bg-muted/30 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
        >
          <Mail className="size-5" />
        </span>
        <div>
          <p className="font-medium text-foreground">Questions about this policy?</p>
          <p className="mt-0.5 text-sm text-muted-foreground text-pretty">
            Email us at{" "}
            <a
              href={`mailto:${email}`}
              className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
            >
              {email}
            </a>{" "}
            or reach out through our contact page.
          </p>
        </div>
      </div>
      <Link
        href="/contact"
        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline sm:self-auto"
      >
        Contact us
      </Link>
    </div>
  );
}

/**
 * Shared shell for every page in the `(legal)` route group: a consistent title,
 * last-updated line, a template disclaimer, a sticky table of contents, and the
 * document body rendered with the marketing site's `Prose` typography. Purely
 * server-rendered so legal pages stay static and fast.
 */
export function LegalPage({
  title,
  description,
  updated,
  effective,
  intro,
  sections,
  contactEmail = siteConfig.legalEmail,
}: {
  title: string;
  description?: React.ReactNode;
  /** ISO date the document was last revised. */
  updated: string;
  /** Optional ISO date the document takes effect. */
  effective?: string;
  /** Optional lead paragraph(s) shown above the numbered sections. */
  intro?: string[];
  sections: LegalSection[];
  contactEmail?: string;
}) {
  return (
    <div className="pb-16 pt-10 md:pt-14">
      <Container>
        {/* --------------------------------------------------------- Header */}
        <header className="max-w-3xl">
          <p className="eyebrow text-primary">Legal</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground text-pretty">
              {description}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {effective ? (
              <span>
                Effective{" "}
                <time dateTime={effective} className="font-medium text-foreground">
                  {formatDate(effective)}
                </time>
              </span>
            ) : null}
            <span>
              Last updated{" "}
              <time dateTime={updated} className="font-medium text-foreground">
                {formatDate(updated)}
              </time>
            </span>
          </div>
        </header>

        {/* ------------------------------------------------------ Disclaimer */}
        <div className="mt-8 flex items-start gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-pretty">
            This document is a customizable template provided with {siteConfig.name}
            . Review and adapt it with qualified legal counsel before relying on it
            for your business.
          </p>
        </div>

        {/* ------------------------------------------------- TOC + document */}
        <div className="mt-10 grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
          <aside>
            <LegalToc sections={sections} />
          </aside>

          <div className="min-w-0 max-w-3xl">
            {intro && intro.length > 0 ? (
              <div className="mb-2 text-[1.05rem] leading-8 text-foreground/90 [&_p]:mt-4 [&_p:first-child]:mt-0 [&_p]:text-pretty">
                {intro.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            ) : null}

            <Prose>
              {sections.map((section, i) => (
                <section
                  key={section.id}
                  id={section.id}
                  className={cn("scroll-mt-24", i === 0 && "[&>h2]:mt-8")}
                >
                  <h2>
                    {i + 1}. {section.title}
                  </h2>
                  <LegalBlocks blocks={section.blocks} />
                </section>
              ))}
            </Prose>

            <LegalContact email={contactEmail} />
          </div>
        </div>
      </Container>
    </div>
  );
}
