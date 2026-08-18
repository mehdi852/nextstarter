import {
  Compass,
  Feather,
  Heart,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Section, SectionHeading } from "@/components/marketing/section";
import { FeatureGrid, type Feature } from "@/components/marketing/feature-grid";
import { CtaBand } from "@/components/marketing/cta-band";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "About",
  path: "/about",
  description:
    "NextStarter is a production-shaped SaaS starter built by people tired of rewriting the same login form. Here's what we believe and why we built it.",
});

const VALUES: Feature[] = [
  {
    icon: Compass,
    title: "Opinionated, not rigid",
    description:
      "We make the hard calls so you don't have to — then get out of your way. Every decision is a sensible default you're free to change.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by default",
    description:
      "Access control, ownership checks, and input validation are wired in from the start, not bolted on after the first incident.",
  },
  {
    icon: Feather,
    title: "Boring on purpose",
    description:
      "We pick proven, unremarkable technology. Boring is what ships, scales, and is still maintainable a year from now.",
  },
  {
    icon: Sparkles,
    title: "Design is a feature",
    description:
      "A hand-built design system means the starter looks intentional from the first screen — not like a template you have to escape.",
  },
  {
    icon: Heart,
    title: "Built for builders",
    description:
      "Everything is readable, typed, and documented, because the person maintaining this next is you — or someone you'll hand it to.",
  },
  {
    icon: Rocket,
    title: "Momentum matters",
    description:
      "The fastest way to lose a project is to stall on setup. We delete the weeks between an idea and a working product.",
  },
];

const STATS: Array<[string, string]> = [
  ["1", "System to learn"],
  ["19", "Typed data models"],
  ["50+", "UI components"],
  ["100%", "TypeScript"],
];

export default function AboutPage() {
  return (
    <>
      {/* --------------------------------------------------------------- Hero */}
      <Section className="pb-0 text-center md:pb-0">
        <SectionHeading
          as="h1"
          eyebrow="About"
          title="We build the boring parts, so you can build the point"
          description="NextStarter started as an internal template we kept copying between projects. It turned into the foundation we wish every SaaS could start from."
        />
      </Section>

      {/* -------------------------------------------------------------- Story */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <SectionHeading
            align="left"
            eyebrow="Why we exist"
            title="Every product deserves a running start"
            titleClassName="text-2xl sm:text-3xl"
          />
          <div className="space-y-5 text-[0.975rem] leading-7 text-foreground/90">
            <p>
              We&apos;d built the same thing too many times. A login form. Email
              verification. A password reset nobody enjoys writing. Stripe
              webhooks that fail silently. An admin panel cobbled together the
              night before launch. Every project, the same weeks of work before
              the actual product could begin.
            </p>
            <p>
              So we built it once, properly, and kept it. NextStarter is that
              foundation — authentication, billing, teams, admin, moderation,
              and email — designed to work together and typed from the database
              to the button. It&apos;s the head start we always wanted.
            </p>
            <p>
              It isn&apos;t a framework to learn or a platform to lock into.
              It&apos;s your codebase from the first commit: readable, editable,
              and yours to take wherever you&apos;re going.
            </p>
          </div>
        </div>
      </Section>

      {/* ------------------------------------------------------------- Values */}
      <Section className="bg-muted/30">
        <SectionHeading
          eyebrow="What we believe"
          title="The principles baked into every screen"
          description="A handful of convictions that shaped every decision in the starter."
        />
        <FeatureGrid features={VALUES} className="mt-14" />
      </Section>

      {/* -------------------------------------------------------------- Stats */}
      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <SectionHeading
            align="left"
            eyebrow="By the numbers"
            title="One coherent system, not a bag of parts"
            description="The starter is deliberately small enough to hold in your head, and complete enough to launch on."
            titleClassName="text-2xl sm:text-3xl"
          />
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border">
            {STATS.map(([stat, label]) => (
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
        title="Come build the fun part"
        description="Start free, kick the tires, and see how much is already done. Your login form is written — the rest is up to you."
        primary={{ label: "Get started free", href: "/sign-up" }}
        secondary={{ label: "Explore the features", href: "/features" }}
      />
    </>
  );
}
