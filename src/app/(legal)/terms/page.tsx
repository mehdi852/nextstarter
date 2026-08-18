import { createMetadata } from "@/lib/seo";
import Link from "next/link";

import { siteConfig, formattedAddress } from "@/lib/site";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";

const UPDATED = "2026-07-16";
const EFFECTIVE = "2026-07-16";

export const metadata = createMetadata({
  title: "Terms of Service",
  path: "/terms",
  description: `The terms and conditions governing your use of ${siteConfig.name}.`,
});

const SECTIONS: LegalSection[] = [
  {
    id: "acceptance",
    title: "Acceptance of these terms",
    blocks: [
      {
        type: "p",
        text: `These Terms of Service ("Terms") are a binding agreement between you and ${siteConfig.legalName} ("${siteConfig.name}", "we", "us", or "our") and govern your access to and use of our websites, applications, APIs, and related services (collectively, the "Service").`,
      },
      {
        type: "p",
        text: "By creating an account, clicking to accept, or otherwise accessing or using the Service, you agree to these Terms. If you are entering into these Terms on behalf of a company or other organization, you represent that you have authority to bind that entity, and “you” refers to that entity.",
      },
      {
        type: "p",
        text: "If you do not agree to these Terms, you may not access or use the Service.",
      },
    ],
  },
  {
    id: "eligibility",
    title: "Eligibility and accounts",
    blocks: [
      {
        type: "p",
        text: "You must be at least 18 years old, or the age of majority in your jurisdiction, to use the Service. The Service is not directed to children.",
      },
      {
        type: "p",
        text: "To access most features you must create an account. You agree to provide accurate, current, and complete information and to keep it up to date. You are responsible for all activity that occurs under your account.",
      },
      {
        type: "ul",
        items: [
          "Keep your credentials confidential and do not share your account.",
          "Notify us immediately of any unauthorized use or suspected security breach.",
          "You are responsible for the acts and omissions of anyone you invite to your account or organization.",
        ],
      },
    ],
  },
  {
    id: "plans-billing",
    title: "Subscriptions, plans, and billing",
    blocks: [
      {
        type: "p",
        text: "Some features require a paid subscription. Pricing, plan limits, and billing intervals are described on our pricing page and at the point of purchase. By subscribing, you authorize us and our payment processor to charge your payment method on a recurring basis until you cancel.",
      },
      {
        type: "ul",
        items: [
          "Subscriptions renew automatically at the end of each billing period unless cancelled beforehand.",
          "Fees are stated exclusive of taxes; you are responsible for applicable taxes, which we may collect.",
          "We may change prices or plan features on prospective renewals with advance notice as required by law.",
        ],
      },
      {
        type: "node",
        node: (
          <p>
            {"Cancellations and refunds are governed by our "}
            <Link href="/refunds">Refund &amp; Cancellation Policy</Link>
            {", which forms part of these Terms."}
          </p>
        ),
      },
    ],
  },
  {
    id: "trials-beta",
    title: "Free trials and beta features",
    blocks: [
      {
        type: "p",
        text: "We may offer free trials or free tiers. Unless stated otherwise, at the end of a trial your subscription will convert to a paid plan and your payment method will be charged, unless you cancel before the trial ends.",
      },
      {
        type: "p",
        text: "We may make beta, preview, or experimental features available. These are provided “as is”, may be changed or withdrawn at any time, and may be subject to additional terms. They are excluded from any service-level commitments.",
      },
    ],
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {"Your use of the Service must comply with our "}
            <Link href="/acceptable-use">Acceptable Use Policy</Link>
            {" (the “AUP”), which is incorporated into these Terms. You must not misuse the Service, interfere with its operation, or attempt to access it using a method other than the interfaces and instructions we provide."}
          </p>
        ),
      },
      {
        type: "p",
        text: "We may investigate suspected violations and may suspend or terminate access for conduct we reasonably believe violates these Terms or the AUP, or that is otherwise harmful to us, other users, or third parties.",
      },
    ],
  },
  {
    id: "your-content",
    title: "Your content and data",
    blocks: [
      {
        type: "p",
        text: "You retain all rights in the content, data, and materials you submit to or create with the Service (“Your Content”). We do not claim ownership of Your Content.",
      },
      {
        type: "p",
        text: "You grant us a worldwide, non-exclusive, royalty-free license to host, store, reproduce, modify (for formatting and display), and transmit Your Content solely as necessary to operate, secure, and provide the Service to you and to comply with law.",
      },
      {
        type: "p",
        text: "You are solely responsible for Your Content and represent that you have the necessary rights to it and that it does not violate these Terms, the AUP, or any law. Where the Service processes personal data on your behalf, that processing is governed by our Data Processing Agreement.",
      },
    ],
  },
  {
    id: "intellectual-property",
    title: "Our intellectual property",
    blocks: [
      {
        type: "p",
        text: `The Service, including all software, design, text, graphics, and trademarks, is owned by ${siteConfig.legalName} or its licensors and is protected by intellectual property laws. Except for the limited rights expressly granted to you, we reserve all rights.`,
      },
      {
        type: "p",
        text: "We grant you a limited, revocable, non-exclusive, non-transferable license to access and use the Service in accordance with these Terms. You may not copy, modify, distribute, sell, lease, reverse engineer, or create derivative works of the Service except as permitted by law.",
      },
      {
        type: "p",
        text: "If you provide feedback or suggestions, you grant us an unrestricted, perpetual right to use them without obligation to you.",
      },
    ],
  },
  {
    id: "third-party",
    title: "Third-party services",
    blocks: [
      {
        type: "p",
        text: "The Service may integrate with or link to third-party products and services that we do not control. Your use of those services is governed by their own terms and privacy policies, and we are not responsible for them.",
      },
    ],
  },
  {
    id: "warranties",
    title: "Disclaimer of warranties",
    blocks: [
      {
        type: "p",
        text: "To the maximum extent permitted by law, the Service is provided “as is” and “as available” without warranties of any kind, whether express, implied, or statutory, including implied warranties of merchantability, fitness for a particular purpose, title, and non-infringement.",
      },
      {
        type: "p",
        text: "We do not warrant that the Service will be uninterrupted, secure, error-free, or that it will meet your requirements. Some jurisdictions do not allow certain disclaimers, so parts of this section may not apply to you.",
      },
    ],
  },
  {
    id: "liability",
    title: "Limitation of liability",
    blocks: [
      {
        type: "p",
        text: `To the maximum extent permitted by law, ${siteConfig.legalName} and its officers, employees, and suppliers will not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits, revenue, data, or goodwill, arising out of or related to your use of the Service.`,
      },
      {
        type: "p",
        text: "Our aggregate liability for all claims relating to the Service will not exceed the greater of (a) the amounts you paid us for the Service in the twelve months before the event giving rise to the liability, or (b) one hundred US dollars (US$100).",
      },
    ],
  },
  {
    id: "indemnification",
    title: "Indemnification",
    blocks: [
      {
        type: "p",
        text: `You agree to defend, indemnify, and hold harmless ${siteConfig.legalName} and its affiliates from any claims, damages, liabilities, and expenses (including reasonable legal fees) arising out of Your Content, your use of the Service, or your violation of these Terms or applicable law.`,
      },
    ],
  },
  {
    id: "termination",
    title: "Term and termination",
    blocks: [
      {
        type: "p",
        text: "These Terms apply while you use the Service. You may stop using the Service and close your account at any time. We may suspend or terminate your access if you breach these Terms, if required by law, or to protect the Service or other users.",
      },
      {
        type: "p",
        text: "On termination, your right to use the Service ceases. We will make Your Content available for export for a limited period as described in our Data Processing Agreement, after which it may be deleted. Provisions that by their nature should survive termination will survive.",
      },
    ],
  },
  {
    id: "changes",
    title: "Changes to the Service and these Terms",
    blocks: [
      {
        type: "p",
        text: "We may modify the Service and these Terms from time to time. If we make material changes, we will provide reasonable notice, for example by posting the updated Terms with a new “Last updated” date or by emailing you. Changes are effective when posted unless stated otherwise.",
      },
      {
        type: "p",
        text: "Your continued use of the Service after changes take effect constitutes acceptance of the updated Terms. If you do not agree, you must stop using the Service.",
      },
    ],
  },
  {
    id: "governing-law",
    title: "Governing law and disputes",
    blocks: [
      {
        type: "p",
        text: `These Terms are governed by the laws of the ${siteConfig.governingLaw}, without regard to its conflict-of-laws rules. Subject to any mandatory rights you have as a consumer, you agree to the exclusive jurisdiction of ${siteConfig.jurisdiction} for any dispute that is not subject to arbitration.`,
      },
      {
        type: "p",
        text: "Before filing a claim, you agree to try to resolve the dispute informally by contacting us. Any claim must be brought within one year after it arises, to the extent permitted by law.",
      },
    ],
  },
  {
    id: "general",
    title: "General terms",
    blocks: [
      {
        type: "ul",
        items: [
          "Entire agreement: these Terms, the AUP, the Privacy Policy, and any order form together form the entire agreement between you and us.",
          "Severability: if any provision is held unenforceable, the remaining provisions remain in effect.",
          "Waiver: our failure to enforce a provision is not a waiver of our right to do so later.",
          "Assignment: you may not assign these Terms without our consent; we may assign them in connection with a merger, acquisition, or sale of assets.",
          "Force majeure: we are not liable for delays or failures caused by events beyond our reasonable control.",
        ],
      },
      {
        type: "p",
        text: `You may contact us regarding these Terms at ${siteConfig.legalEmail} or by mail at ${formattedAddress()}.`,
      },
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      description={`The rules for using ${siteConfig.name}. Please read them carefully — they include important limitations of liability and your responsibilities.`}
      updated={UPDATED}
      effective={EFFECTIVE}
      intro={[
        `These Terms govern your use of ${siteConfig.name}. They cover how accounts and subscriptions work, what you may and may not do, who owns what, and how disputes are handled.`,
      ]}
      sections={SECTIONS}
      contactEmail={siteConfig.legalEmail}
    />
  );
}
