import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  FileText,
  Mail,
  MessageCircle,
  Newspaper,
  Sparkles,
} from "lucide-react";

import { siteConfig } from "@/lib/site";
import { Section, SectionHeading } from "@/components/marketing/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Help & support",
  path: "/help",
  description: `Find answers fast or reach the ${siteConfig.name} team. Browse the FAQ, explore guides, or contact support directly.`,
});

const CHANNELS: Array<{
  icon: typeof MessageCircle;
  title: string;
  body: string;
  href: string;
  cta: string;
}> = [
  {
    icon: MessageCircle,
    title: "Frequently asked questions",
    body: "Instant answers on getting started, billing, security, and the technical details.",
    href: "/faq",
    cta: "Browse the FAQ",
  },
  {
    icon: Mail,
    title: "Contact support",
    body: "Can't find what you need? Send us a message and a real person will reply, usually within a business day.",
    href: "/contact",
    cta: "Contact us",
  },
  {
    icon: CreditCard,
    title: "Billing & plans",
    body: "Compare tiers and see how upgrades, downgrades, and cancellations work before you reach out.",
    href: "/pricing",
    cta: "See pricing",
  },
  {
    icon: Sparkles,
    title: "Product & features",
    body: "Explore what's built in — auth, teams, billing, admin, moderation, and the design system.",
    href: "/features",
    cta: "Explore features",
  },
  {
    icon: Newspaper,
    title: "Blog & guides",
    body: "Deep-dives, updates, and walkthroughs from the team.",
    href: "/blog",
    cta: "Read the blog",
  },
  {
    icon: FileText,
    title: "Legal & privacy",
    body: "Read our terms, privacy policy, and data processing agreement.",
    href: "/privacy",
    cta: "Privacy policy",
  },
];

export default function HelpPage() {
  return (
    <>
      <Section className="pb-0 text-center md:pb-0">
        <SectionHeading
          as="h1"
          eyebrow="Help center"
          title="How can we help?"
          description="Start with the FAQ for instant answers, or reach our team directly — whatever gets you unblocked fastest."
        />
      </Section>

      <Section>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CHANNELS.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="group flex flex-col rounded-xl border bg-card p-6 shadow-sm outline-none transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-11 items-center justify-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                <c.icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-lg font-semibold tracking-tight">
                {c.title}
              </h2>
              <p className="mt-1.5 flex-1 text-sm text-muted-foreground text-pretty">
                {c.body}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                {c.cta}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </Section>

      <CtaBand
        eyebrow="Still stuck?"
        title="We're here to help"
        description="Send us a message and we'll get back to you, usually within one business day."
        primary={{ label: "Contact support", href: "/contact" }}
        secondary={{ label: "Browse the FAQ", href: "/faq" }}
      />
    </>
  );
}
