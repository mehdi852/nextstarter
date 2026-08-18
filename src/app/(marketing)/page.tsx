import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  LayoutDashboard,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Container, Section, SectionHeading } from "@/components/marketing/section";
import { FeatureGrid, type Feature } from "@/components/marketing/feature-grid";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { LogoCloud } from "@/components/marketing/logo-cloud";
import { CtaBand } from "@/components/marketing/cta-band";
import { ProductPreview } from "@/components/marketing/product-preview";

export const metadata: Metadata = {
  description:
    "NextStarter is a production-shaped SaaS starter with authentication, billing, teams, and an admin panel — so you can start on feature one, not plumbing.",
  alternates: { canonical: "/" },
};

const FEATURES: Feature[] = [
  {
    icon: ShieldCheck,
    title: "Auth & access control",
    description:
      "Email/password and Google sign-in, email verification, and a server-only DAL enforcing role- and ownership-based access on every action.",
  },
  {
    icon: CreditCard,
    title: "Billing that just works",
    description:
      "Stripe Checkout, the customer portal, and webhook-synced subscriptions for both personal and team accounts, wired to a shared plan config.",
  },
  {
    icon: Users,
    title: "Teams & organizations",
    description:
      "Multi-tenant orgs with invitations, roles, and per-seat billing. Switch between personal and team context without losing your place.",
  },
  {
    icon: LayoutDashboard,
    title: "Admin & moderation",
    description:
      "A gated admin panel for users, subscriptions, and feature flags, plus a moderation queue and a full audit trail of every privileged action.",
  },
  {
    icon: Mail,
    title: "Transactional email",
    description:
      "Branded React Email templates sent through Resend for verification, password resets, invitations, and receipts — previewable in development.",
  },
  {
    icon: Zap,
    title: "Built for velocity",
    description:
      "Next.js App Router, a typed Prisma schema, a hand-built design system, and end-to-end tests. Sensible defaults you can actually ship on.",
  },
];

const STEPS = [
  {
    title: "Clone & configure",
    description:
      "Copy the repo, drop in your Supabase, Auth, Stripe, and Resend keys, and run one migration. The env is validated at boot so nothing fails silently.",
  },
  {
    title: "Make it yours",
    description:
      "Swap the tokens, wordmark, and copy. Every screen is built from one documented design system, so a rebrand is a config change — not a rewrite.",
  },
  {
    title: "Ship & scale",
    description:
      "Deploy to Vercel with pooled Postgres and webhooks in place. Add features on top of auth, billing, and teams that already work end to end.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative isolate overflow-hidden">
        {/* Decorative background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center"
        >
          <div className="h-[38rem] w-[38rem] rounded-full bg-brand-400/20 blur-3xl dark:bg-brand-500/15" />
        </div>

        <Container className="pt-20 pb-16 text-center md:pt-28">
          <div className="mx-auto flex max-w-3xl flex-col items-center">
            <Badge variant="brand" className="gap-1.5 px-3 py-1">
              <Sparkles className="size-3.5" aria-hidden="true" />
              The batteries-included SaaS starter
            </Badge>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-6xl">
              Launch your SaaS on{" "}
              <span className="text-primary">day one</span>, not month three
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground text-pretty sm:text-xl">
              NextStarter ships the plumbing every product needs — auth, billing,
              teams, admin, and email — so your first commit can be a feature, not
              a login form.
            </p>
            <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
              <Link
                href="/sign-up"
                className={cn(buttonVariants({ size: "lg" }), "group")}
              >
                Start building free
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/pricing"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
              >
                View pricing
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              No credit card required · Free plan forever
            </p>
          </div>

          <ProductPreview className="mx-auto mt-16 max-w-5xl" />
        </Container>
      </section>

      {/* ---------------------------------------------------------- Logo cloud */}
      <Section className="!py-12">
        <LogoCloud />
      </Section>

      {/* ------------------------------------------------------------ Features */}
      <Section id="features">
        <SectionHeading
          eyebrow="Everything included"
          title="A complete foundation, not a blank canvas"
          description="Every subsystem a real product needs — designed to work together, typed end to end, and ready to build on."
        />
        <FeatureGrid features={FEATURES} className="mt-14" />
      </Section>

      {/* -------------------------------------------------------- How it works */}
      <Section className="bg-muted/30">
        <SectionHeading
          eyebrow="How it works"
          title="From clone to production in three steps"
          description="The boring parts are done. Your job is the part only you can build."
        />
        <div className="mt-16">
          <HowItWorks steps={STEPS} />
        </div>
      </Section>

      {/* ---------------------------------------------------------- Split stat */}
      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="max-w-xl">
            <SectionHeading
              align="left"
              eyebrow="Why NextStarter"
              title="Skip the six weeks nobody wants to build"
              description="Auth flows, permission checks, Stripe webhooks, org invitations, an admin panel — the same undifferentiated work on every project. It's already here, done properly."
            />
            <Link
              href="/features"
              className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4"
            >
              Explore every feature
              <ArrowRight className="size-4" />
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border">
            {[
              ["6 weeks", "Saved on setup"],
              ["19", "Data models, typed"],
              ["50+", "UI components"],
              ["100%", "TypeScript"],
            ].map(([stat, label]) => (
              <div key={label} className="bg-card p-7">
                <dt className="font-display text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
                  {stat}
                </dt>
                <dd className="mt-1 text-sm text-muted-foreground">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      {/* ----------------------------------------------------------------- CTA */}
      <CtaBand
        title="Ready to build the fun part?"
        description="Start free, invite your team, and upgrade when you're ready. Your login form is already written."
        primary={{ label: "Get started free", href: "/sign-up" }}
        secondary={{ label: "See the pricing", href: "/pricing" }}
      />
    </>
  );
}
