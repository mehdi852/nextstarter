import { createMetadata } from "@/lib/seo";
import Link from "next/link";

import { siteConfig } from "@/lib/site";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";

const UPDATED = "2026-07-16";
const EFFECTIVE = "2026-07-16";

export const metadata = createMetadata({
  title: "Refund & Cancellation Policy",
  path: "/refunds",
  description: `How subscriptions, cancellations, and refunds work at ${siteConfig.name}.`,
});

const SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {`This policy explains how billing, cancellations, and refunds work for paid ${siteConfig.name} subscriptions. It supplements our `}
            <Link href="/terms">Terms of Service</Link>
            {". Nothing here limits any non-waivable statutory rights you may have as a consumer."}
          </p>
        ),
      },
    ],
  },
  {
    id: "billing-cycles",
    title: "Subscriptions and billing cycles",
    blocks: [
      {
        type: "p",
        text: "Paid plans are billed in advance on a recurring basis — monthly or annually, depending on the plan you choose. Each subscription renews automatically at the start of the next billing period using your payment method on file, until you cancel.",
      },
      {
        type: "ul",
        items: [
          "Monthly plans renew every month on your billing date.",
          "Annual plans renew every year on your billing date.",
          "Applicable taxes may be added at checkout and on renewal.",
        ],
      },
    ],
  },
  {
    id: "cancellations",
    title: "How to cancel",
    blocks: [
      {
        type: "p",
        text: "You can cancel your subscription at any time from your billing settings in the dashboard. Cancellation stops future renewals; it does not retroactively refund the current period.",
      },
      {
        type: "p",
        text: "When you cancel, you keep access to paid features until the end of the current billing period. After that, your account moves to the free plan (or is closed if you request deletion), and paid features become unavailable.",
      },
    ],
  },
  {
    id: "refunds",
    title: "Refunds",
    blocks: [
      {
        type: "p",
        text: "Except where required by law or expressly stated in this policy, payments are non-refundable and we do not provide refunds or credits for partial billing periods, unused time, or features you did not use.",
      },
      {
        type: "p",
        text: "That said, we want you to be satisfied. If you experience a billing error or a significant problem with the Service that we cannot resolve, contact us and we will review your situation in good faith and may, at our discretion, issue a full or prorated refund or account credit.",
      },
    ],
  },
  {
    id: "trials",
    title: "Free trials",
    blocks: [
      {
        type: "p",
        text: "If your plan includes a free trial, you will not be charged during the trial. Unless you cancel before the trial ends, your subscription will begin automatically and your payment method will be charged for the first billing period. We will not refund charges simply because you forgot to cancel, but you may cancel immediately to stop further renewals.",
      },
    ],
  },
  {
    id: "annual-plans",
    title: "Annual plans",
    blocks: [
      {
        type: "p",
        text: "Annual plans are paid up front for the year at a discount. If you cancel an annual plan partway through the term, you keep access until the end of the paid year, and the amount already paid is non-refundable except where required by law or agreed by us in writing.",
      },
    ],
  },
  {
    id: "failed-payments",
    title: "Failed payments and downgrades",
    blocks: [
      {
        type: "p",
        text: "If a renewal payment fails, we may retry the charge and notify you. If payment cannot be collected after a reasonable period, we may suspend paid features or downgrade your account to the free plan. You remain responsible for amounts properly due for the Service you received.",
      },
    ],
  },
  {
    id: "price-changes",
    title: "Price changes",
    blocks: [
      {
        type: "p",
        text: "We may change subscription prices. Any change applies to future billing periods and we will give you advance notice as required by law. If you do not agree to a price change, you may cancel before it takes effect.",
      },
    ],
  },
  {
    id: "chargebacks",
    title: "Disputes and chargebacks",
    blocks: [
      {
        type: "p",
        text: "If you believe you were charged in error, please contact us first — we can usually resolve billing issues quickly. Initiating a chargeback without contacting us may result in suspension of your account while the dispute is investigated.",
      },
    ],
  },
  {
    id: "statutory-rights",
    title: "Consumer cooling-off rights",
    blocks: [
      {
        type: "p",
        text: "Consumers in the EEA, UK, and certain other jurisdictions may have a statutory right to withdraw from a purchase within a cooling-off period (typically 14 days). Where you ask us to begin providing the Service immediately during that period, you acknowledge that your right to withdraw may end once the Service has been fully performed. These statutory rights are not affected by anything in this policy.",
      },
    ],
  },
  {
    id: "how-to-request",
    title: "How to request a refund",
    blocks: [
      {
        type: "p",
        text: `To request a refund or ask a billing question, email ${siteConfig.supportEmail} from the email address associated with your account and include your account details and the reason for your request. We aim to respond within a few business days.`,
      },
    ],
  },
];

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refund & Cancellation Policy"
      description="Clear, no-surprises rules for how billing, cancellations, and refunds work — plus your consumer rights."
      updated={UPDATED}
      effective={EFFECTIVE}
      intro={[
        `We aim to keep billing simple and fair. This policy explains how ${siteConfig.name} subscriptions renew, how to cancel, and when refunds are available.`,
      ]}
      sections={SECTIONS}
      contactEmail={siteConfig.supportEmail}
    />
  );
}
