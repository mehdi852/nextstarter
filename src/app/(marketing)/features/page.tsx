import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Building2,
  Check,
  CreditCard,
  Database,
  FileText,
  Fingerprint,
  KeyRound,
  LayoutDashboard,
  Mail,
  Palette,
  Scale,
  ShieldCheck,
  Users,
  Webhook,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Section, SectionHeading } from "@/components/marketing/section";
import { FeatureGrid, type Feature } from "@/components/marketing/feature-grid";
import { CtaBand } from "@/components/marketing/cta-band";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Features",
  path: "/features",
  description:
    "Authentication, billing, teams, admin, moderation, email, and a hand-built design system — every subsystem a real SaaS needs, built to work together.",
});

const CORE: Feature[] = [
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
      "The App Router, a typed database schema, a hand-built design system, and end-to-end tests. Sensible defaults you can actually ship on.",
  },
];

type DeepDive = {
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
  panel: React.ReactNode;
};

/** A compact, CSS-only faux UI panel for the deep-dive rows (decorative). */
function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl border bg-card p-5 shadow-lg ring-1 ring-black/5 sm:p-6 dark:ring-white/5"
    >
      {children}
    </div>
  );
}

function FauxRow({ icon: Icon, label, trailing }: { icon: LucideIcon; label: string; trailing?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2.5">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
        <Icon className="size-4" />
      </span>
      <span className="h-2 rounded-full bg-muted-foreground/25" style={{ width: `${label.length * 5}px` }} />
      <div className="ml-auto">{trailing}</div>
    </div>
  );
}

const DEEP_DIVES: DeepDive[] = [
  {
    eyebrow: "Authentication",
    title: "Sign-in you don't have to think about",
    description:
      "The whole identity surface is done: multiple providers, verification, recovery, and a layered gate that keeps the real check on the server.",
    points: [
      "Email/password with bcrypt hashing and Google OAuth",
      "Email verification and secure, single-use password resets",
      "An optimistic proxy for fast redirects, backed by a server-only DAL",
      "Role, status, and ownership re-checked from the database every request",
    ],
    panel: (
      <Panel>
        <div className="space-y-2.5">
          <FauxRow
            icon={Fingerprint}
            label="Email & password"
            trailing={<Badge variant="success" className="text-[10px]">Verified</Badge>}
          />
          <FauxRow icon={KeyRound} label="Google OAuth" trailing={<Check className="size-4 text-primary" />} />
          <FauxRow icon={ShieldCheck} label="Role-based access" trailing={<Badge variant="brand" className="text-[10px]">ADMIN</Badge>} />
        </div>
      </Panel>
    ),
  },
  {
    eyebrow: "Billing",
    title: "Subscriptions that stay in sync",
    description:
      "One plan config powers the pricing page, checkout, and the webhook handler — so prices never drift and a paid customer is always exactly that.",
    points: [
      "Stripe Checkout and the customer portal, wired end to end",
      "Idempotent webhooks that survive at-least-once delivery",
      "A Stripe customer per user and per organization",
      "Plan-gating helpers enforced in the DAL and every Server Action",
    ],
    panel: (
      <Panel>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="h-2.5 w-20 rounded-full bg-foreground/70" />
            <div className="h-2 w-28 rounded-full bg-muted-foreground/25" />
          </div>
          <Badge variant="brand">Pro</Badge>
        </div>
        <div className="mt-4 space-y-2.5">
          <FauxRow icon={CreditCard} label="Payment method" trailing={<span className="text-[11px] text-muted-foreground">•••• 4242</span>} />
          <FauxRow icon={FileText} label="Invoice history" trailing={<Check className="size-4 text-primary" />} />
        </div>
      </Panel>
    ),
  },
  {
    eyebrow: "Teams",
    title: "Multi-tenant from the first commit",
    description:
      "Organizations, invitations, and roles are built in — with authorization scoped to real membership and every action captured in an audit log.",
    points: [
      "Create organizations with unique slugs and a live active-org switcher",
      "Invite members by email, accept, resend, and revoke",
      "Owner, admin, and member roles enforced on every org action",
      "Shared billing and a complete audit trail",
    ],
    panel: (
      <Panel>
        <div className="mb-3 flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand-700 text-xs font-semibold text-white">AC</span>
          <div className="space-y-1">
            <div className="h-2 w-24 rounded-full bg-foreground/70" />
            <div className="h-1.5 w-16 rounded-full bg-muted-foreground/25" />
          </div>
        </div>
        <div className="space-y-2.5">
          <FauxRow icon={Users} label="Maya · Owner" trailing={<Badge variant="brand" className="text-[10px]">OWNER</Badge>} />
          <FauxRow icon={Users} label="Devan · Admin" trailing={<Badge variant="outline" className="text-[10px]">ADMIN</Badge>} />
          <FauxRow icon={Building2} label="Invite pending" trailing={<Badge variant="warning" className="text-[10px]">Sent</Badge>} />
        </div>
      </Panel>
    ),
  },
];

const MORE: Feature[] = [
  {
    icon: Bell,
    title: "In-app notifications",
    description: "A notifications bell and preference center, with optional email fan-out by user preference.",
  },
  {
    icon: Scale,
    title: "Moderation queue",
    description: "Report content, review it as a moderator, and hide, warn, or suspend — all logged to the audit trail.",
  },
  {
    icon: Palette,
    title: "Design system",
    description: "A hand-built, token-driven component library with cookie-based light and dark themes.",
  },
  {
    icon: Webhook,
    title: "API & webhooks",
    description: "Programmatic access with hashed API keys and outbound webhooks for your integrations.",
  },
  {
    icon: FileText,
    title: "Audit logs",
    description: "Every privileged action is recorded with actor, target, and context for accountability.",
  },
  {
    icon: Database,
    title: "Typed database",
    description: "A production-shaped Postgres schema through Prisma, typed end to end and ready to extend.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      {/* --------------------------------------------------------------- Hero */}
      <Section className="pb-0 text-center md:pb-0">
        <div className="mx-auto max-w-3xl">
          <Badge variant="brand" className="mx-auto">Features</Badge>
          <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-5xl">
            Everything a real product needs, already wired together
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-muted-foreground text-pretty">
            NextStarter isn&apos;t a pile of snippets. It&apos;s a coherent
            foundation where auth, billing, teams, and admin were designed to
            work as one system — typed, tested, and ready to build on.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/sign-up" className={cn(buttonVariants({ size: "lg" }), "group")}>
              Start building free
              <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/pricing" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
              View pricing
            </Link>
          </div>
        </div>
      </Section>

      {/* -------------------------------------------------------- Core grid */}
      <Section>
        <FeatureGrid features={CORE} />
      </Section>

      {/* ----------------------------------------------------- Deep dives */}
      <Section className="bg-muted/30 py-20 md:py-24">
        <div className="flex flex-col gap-20 md:gap-28">
          {DEEP_DIVES.map((dive, i) => (
            <div
              key={dive.title}
              className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
            >
              <div className={cn(i % 2 === 1 && "lg:order-2")}>
                <SectionHeading
                  align="left"
                  eyebrow={dive.eyebrow}
                  title={dive.title}
                  description={dive.description}
                  titleClassName="text-2xl sm:text-3xl"
                />
                <ul className="mt-6 space-y-3">
                  {dive.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="text-pretty">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={cn(i % 2 === 1 && "lg:order-1")}>{dive.panel}</div>
            </div>
          ))}
        </div>
      </Section>

      {/* ----------------------------------------------------- More features */}
      <Section>
        <SectionHeading
          eyebrow="And plenty more"
          title="The rest of the checklist"
          description="The smaller pieces that quietly make a product feel finished."
        />
        <FeatureGrid features={MORE} className="mt-14" />
      </Section>

      {/* ----------------------------------------------------------------- CTA */}
      <CtaBand
        title="See it running in your own repo"
        description="Clone the starter, drop in your keys, and every feature on this page is live. Your first commit can be a feature."
        primary={{ label: "Get started free", href: "/sign-up" }}
        secondary={{ label: "Compare plans", href: "/pricing" }}
      />
    </>
  );
}
