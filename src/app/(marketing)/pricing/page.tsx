import { CircleCheckBig } from "lucide-react";

import { createMetadata } from "@/lib/seo";

import { Section, SectionHeading } from "@/components/marketing/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { FaqAccordion, type FaqItem } from "@/components/marketing/faq-accordion";
import { PricingPlans } from "./pricing-plans";
import { FeatureMatrix } from "./feature-matrix";

export const metadata = createMetadata({
  title: "Pricing",
  path: "/pricing",
  description:
    "Simple, transparent pricing for individuals and teams. Start free, upgrade when you're ready, and change or cancel anytime.",
});

const INCLUDED = [
  "Email & Google sign-in",
  "Light & dark themes",
  "Two-factor authentication",
  "99.9% uptime target",
  "Data export anytime",
  "No setup fees",
];

const BILLING_FAQ: FaqItem[] = [
  {
    question: "Can I change plans later?",
    answer:
      "Yes. Upgrade, downgrade, or cancel at any time from your billing settings. Changes are prorated, so you only ever pay for what you use.",
  },
  {
    question: "What happens when my trial or free plan runs out?",
    answer:
      "The Free plan never expires — it's free forever. If you're on a paid plan and cancel, you keep access until the end of the billing period, then drop back to Free without losing your data.",
  },
  {
    question: "Do you offer annual billing?",
    answer:
      "We do. Switch the toggle above to annual to save on every paid plan. You're billed once per year at the discounted rate.",
  },
  {
    question: "Which payment methods do you accept?",
    answer:
      "All major credit and debit cards, processed securely through Stripe. We never see or store your card details.",
  },
  {
    question: "Can I get an invoice or receipt?",
    answer:
      "Every payment generates a receipt, and invoices are available from the customer portal for your accounting team.",
  },
  {
    question: "Do you offer discounts for startups or non-profits?",
    answer:
      "Get in touch and tell us about your project — we're happy to help early-stage teams and non-profits get started.",
  },
];

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ interval?: string; plan?: string }>;
}) {
  const sp = await searchParams;
  const initialCycle = sp.interval === "annual" ? "annual" : "monthly";

  return (
    <>
      {/* --------------------------------------------------------------- Hero */}
      <Section className="pb-0 md:pb-0">
        <SectionHeading
          as="h1"
          eyebrow="Pricing"
          title="Simple, transparent pricing"
          description="Start free and stay free for as long as you like. Upgrade when your product takes off — no hidden fees, no surprises, cancel anytime."
        />
      </Section>

      {/* ------------------------------------------------------------- Plans */}
      <Section className="pt-12 md:pt-14">
        <PricingPlans initialCycle={initialCycle} />

        <p className="mt-10 text-center text-sm text-muted-foreground">
          Prices in USD. Taxes may apply. Paid plans start Stripe Checkout;
          you&apos;ll only be charged once you confirm.
        </p>

        {/* Everything-included strip */}
        <div className="mt-14 rounded-2xl border bg-muted/30 p-6 sm:p-8">
          <p className="eyebrow text-center text-muted-foreground/70">
            Every plan includes
          </p>
          <ul className="mx-auto mt-6 grid max-w-3xl grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 md:grid-cols-3">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm">
                <CircleCheckBig
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* --------------------------------------------------- Comparison table */}
      <Section className="bg-muted/30 py-20 md:py-24">
        <SectionHeading
          eyebrow="Compare"
          title="Every feature, side by side"
          description="A complete breakdown of what's included at each tier."
        />
        <div className="mt-12">
          <FeatureMatrix />
        </div>
      </Section>

      {/* ---------------------------------------------------------- Billing FAQ */}
      <Section>
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            eyebrow="Billing questions"
            title="Questions about pricing"
            description="Everything you need to know about plans, payments, and billing."
          />
          <div className="mt-12">
            <FaqAccordion items={BILLING_FAQ} />
          </div>
        </div>
      </Section>

      {/* ----------------------------------------------------------------- CTA */}
      <CtaBand
        title="Start free today"
        description="No credit card required. Create your workspace in under a minute and upgrade whenever you're ready."
        primary={{ label: "Get started free", href: "/sign-up" }}
        secondary={{ label: "Read the FAQ", href: "/faq" }}
      />
    </>
  );
}
