import Link from "next/link";
import { MessageCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site";
import { buttonVariants } from "@/components/ui/button";
import { Section, SectionHeading } from "@/components/marketing/section";
import { FaqAccordion, type FaqItem } from "@/components/marketing/faq-accordion";
import { CtaBand } from "@/components/marketing/cta-band";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "FAQ",
  path: "/faq",
  description:
    "Answers to common questions about NextStarter — what it is, how billing works, security and data, and the technical details.",
});

const GROUPS: Array<{ title: string; items: FaqItem[] }> = [
  {
    title: "Getting started",
    items: [
      {
        question: "What exactly is NextStarter?",
        answer:
          "A production-shaped SaaS starter: authentication, billing, teams, an admin panel, moderation, transactional email, and a hand-built design system — wired together and typed end to end, so you can start on feature one instead of plumbing.",
      },
      {
        question: "Who is it for?",
        answer:
          "Founders and teams building a new SaaS who don't want to spend the first month rebuilding auth and billing. It works equally well for a solo project and a multi-tenant team product.",
      },
      {
        question: "Do I need to be an expert to use it?",
        answer:
          "If you're comfortable with React and TypeScript, you'll be at home. Everything is readable and documented, and the code follows a consistent set of conventions you can learn once and apply everywhere.",
      },
    ],
  },
  {
    title: "Product & features",
    items: [
      {
        question: "Does it support both personal and team accounts?",
        answer:
          "Yes. Individuals get a personal workspace, and teams get multi-tenant organizations with invitations, roles, and shared billing. Users can switch between personal and team context without losing their place.",
      },
      {
        question: "Can I customize the design?",
        answer:
          "Completely. The design system is token-driven, so changing the colors, typography, and radius is a config change rather than a rewrite. Light and dark themes are built in.",
      },
      {
        question: "Is there an admin panel?",
        answer:
          "There is — gated to platform admins. It covers user management, subscriptions, feature flags, a moderation queue, and an audit log of every privileged action.",
      },
    ],
  },
  {
    title: "Billing & plans",
    items: [
      {
        question: "How does billing work?",
        answer:
          "Payments run through Stripe Checkout and the customer portal. Subscriptions are kept in sync by idempotent webhooks, and a Stripe customer is created for each user and each organization.",
      },
      {
        question: "Can I change or cancel my plan?",
        answer:
          "Anytime, from your billing settings. Upgrades and downgrades are prorated, and if you cancel you keep access until the end of the billing period before dropping back to Free.",
      },
      {
        question: "Is there a free plan?",
        answer:
          "Yes — the Free plan is free forever and doesn't require a credit card. See the pricing page for a full comparison of what's included at each tier.",
      },
    ],
  },
  {
    title: "Security & data",
    items: [
      {
        question: "How is access controlled?",
        answer:
          "Every protected route and Server Action runs through a server-only data access layer that re-checks role, status, and ownership against the database — never trusting the session token alone. An optimistic proxy handles fast redirects on top of that.",
      },
      {
        question: "Where is my data stored?",
        answer:
          "In your own Postgres database (Supabase by default), accessed through a typed schema. You own the database and can export or migrate your data whenever you like.",
      },
      {
        question: "How are passwords and secrets handled?",
        answer:
          "Passwords are hashed with bcrypt and never stored in plain text. Secrets are read only on the server and never shipped to the browser, and API keys are stored as hashes.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <>
      {/* --------------------------------------------------------------- Hero */}
      <Section className="pb-0 text-center md:pb-0">
        <SectionHeading
          as="h1"
          eyebrow="FAQ"
          title="Frequently asked questions"
          description="Can't find what you're looking for? Reach out — we're happy to help."
        />
      </Section>

      {/* ---------------------------------------------------------- FAQ groups */}
      <Section>
        <div className="mx-auto flex max-w-3xl flex-col gap-14">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <h2 className="mb-6 font-display text-xl font-semibold tracking-tight">
                {group.title}
              </h2>
              <FaqAccordion items={group.items} />
            </div>
          ))}

          {/* Still have questions */}
          <div className="flex flex-col items-center gap-4 rounded-2xl border bg-muted/30 px-6 py-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
              <MessageCircle className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold tracking-tight">
                Still have questions?
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground text-pretty">
                We usually reply within a business day.
              </p>
            </div>
            <div className="mt-1 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/contact"
                className={cn(buttonVariants({ size: "sm" }))}
              >
                Contact us
              </Link>
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Email us
              </a>
            </div>
          </div>
        </div>
      </Section>

      {/* ----------------------------------------------------------------- CTA */}
      <CtaBand
        title="Ready when you are"
        description="Start free and see how much is already built. No credit card required."
        primary={{ label: "Get started free", href: "/sign-up" }}
        secondary={{ label: "Explore features", href: "/features" }}
      />
    </>
  );
}
