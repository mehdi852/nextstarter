import { createMetadata } from "@/lib/seo";
import Link from "next/link";

import { siteConfig, formattedAddress } from "@/lib/site";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";

const UPDATED = "2026-07-16";
const EFFECTIVE = "2026-07-16";

export const metadata = createMetadata({
  title: "Privacy Policy",
  path: "/privacy",
  description: `How ${siteConfig.name} collects, uses, shares, and protects your personal information.`,
});

const SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: "Overview and scope",
    blocks: [
      {
        type: "p",
        text: `This Privacy Policy explains how ${siteConfig.legalName} ("${siteConfig.name}", "we", "us") collects, uses, shares, and protects personal information when you use our websites and services (the "Service").`,
      },
      {
        type: "p",
        text: "When you use the Service to process personal data about your own end users, you act as the controller and we act as your processor. That processing is governed by our Data Processing Agreement in addition to this Policy.",
      },
    ],
  },
  {
    id: "information-we-collect",
    title: "Information we collect",
    blocks: [
      { type: "h3", text: "Information you provide" },
      {
        type: "ul",
        items: [
          "Account data: name, email address, password (stored hashed), and profile details.",
          "Billing data: plan, billing contact, and transaction records. Card details are handled by our payment processor, not stored by us.",
          "Content: data, files, and materials you submit to the Service.",
          "Communications: messages you send us via support, contact forms, or email.",
        ],
      },
      { type: "h3", text: "Information we collect automatically" },
      {
        type: "ul",
        items: [
          "Usage data: pages viewed, features used, and actions taken within the Service.",
          "Device and log data: IP address, browser type, operating system, and timestamps.",
          "Cookies and similar technologies, as described in our Cookie Policy.",
        ],
      },
      { type: "h3", text: "Information from third parties" },
      {
        type: "p",
        text: "If you sign in with a third-party provider (for example, Google), we receive basic profile information from that provider as permitted by your settings with them.",
      },
    ],
  },
  {
    id: "how-we-use",
    title: "How we use information",
    blocks: [
      {
        type: "ul",
        items: [
          "Provide, maintain, secure, and improve the Service.",
          "Authenticate you and manage your account and subscriptions.",
          "Process payments and send billing and transactional communications.",
          "Respond to support requests and communicate with you about the Service.",
          "Detect, prevent, and address fraud, abuse, and security incidents.",
          "Comply with legal obligations and enforce our terms.",
          "With your consent, send marketing communications and measure their effectiveness.",
        ],
      },
    ],
  },
  {
    id: "legal-bases",
    title: "Legal bases for processing (EEA/UK)",
    blocks: [
      {
        type: "p",
        text: "If you are in the European Economic Area or the United Kingdom, we process personal data on the following legal bases:",
      },
      {
        type: "ul",
        items: [
          "Contract: to provide the Service you have signed up for.",
          "Legitimate interests: to secure, improve, and market our Service, balanced against your rights.",
          "Consent: for certain cookies and marketing, which you may withdraw at any time.",
          "Legal obligation: to comply with applicable laws, such as tax and accounting requirements.",
        ],
      },
    ],
  },
  {
    id: "cookies",
    title: "Cookies and tracking",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {"We use cookies and similar technologies to run the Service, remember your preferences, and understand usage. You can manage non-essential cookies at any time. For full details and controls, see our "}
            <Link href="/cookies">Cookie Policy</Link>
            {"."}
          </p>
        ),
      },
    ],
  },
  {
    id: "how-we-share",
    title: "How we share information",
    blocks: [
      {
        type: "p",
        text: "We do not sell your personal information. We share it only as described below:",
      },
      {
        type: "ul",
        items: [
          "Service providers (subprocessors) who process data on our behalf under contract, such as hosting, email delivery, and payment processing.",
          "Professional advisors and authorities where required by law or to protect rights, safety, and security.",
          "In connection with a merger, acquisition, or sale of assets, subject to this Policy.",
          "With your consent or at your direction.",
        ],
      },
      {
        type: "node",
        node: (
          <p>
            {"A current list of the subprocessors we use is available on our "}
            <Link href="/subprocessors">Subprocessors</Link>
            {" page."}
          </p>
        ),
      },
    ],
  },
  {
    id: "retention",
    title: "Data retention",
    blocks: [
      {
        type: "p",
        text: "We retain personal information for as long as needed to provide the Service, comply with legal obligations, resolve disputes, and enforce our agreements. When data is no longer needed, we delete or anonymize it. Retention periods vary based on the type of data and the purpose for which it was collected.",
      },
    ],
  },
  {
    id: "security",
    title: "How we protect information",
    blocks: [
      {
        type: "p",
        text: "We use technical and organizational measures designed to protect personal information, including encryption in transit, access controls, and least-privilege practices. No method of transmission or storage is completely secure, so we cannot guarantee absolute security.",
      },
    ],
  },
  {
    id: "transfers",
    title: "International data transfers",
    blocks: [
      {
        type: "p",
        text: "We may process and store information in countries other than where you live, including the United States. Where we transfer personal data internationally, we rely on appropriate safeguards such as the European Commission’s Standard Contractual Clauses.",
      },
    ],
  },
  {
    id: "your-rights",
    title: "Your rights and choices",
    blocks: [
      {
        type: "p",
        text: "Depending on where you live, you may have rights to access, correct, delete, or port your personal information, to object to or restrict certain processing, and to withdraw consent. To exercise these rights, contact us using the details below. We will respond within the timeframe required by law and will not discriminate against you for exercising them.",
      },
      {
        type: "ul",
        items: [
          "EEA/UK residents may lodge a complaint with their local data protection authority.",
          "California residents have rights under the CCPA/CPRA, including the right to know, delete, correct, and opt out of “sharing” for cross-context behavioral advertising.",
          "You can opt out of marketing emails using the unsubscribe link in any such email.",
        ],
      },
    ],
  },
  {
    id: "children",
    title: "Children’s privacy",
    blocks: [
      {
        type: "p",
        text: "The Service is not directed to children under 16, and we do not knowingly collect personal information from them. If you believe a child has provided us personal information, please contact us so we can delete it.",
      },
    ],
  },
  {
    id: "dnt",
    title: "Do Not Track and Global Privacy Control",
    blocks: [
      {
        type: "p",
        text: "Some browsers offer “Do Not Track” or Global Privacy Control (GPC) signals. Where required by law, we honor GPC signals as a valid request to opt out of the sale or sharing of personal information for the browser that sends them.",
      },
    ],
  },
  {
    id: "changes",
    title: "Changes to this Policy",
    blocks: [
      {
        type: "p",
        text: "We may update this Policy from time to time. If we make material changes, we will notify you by posting the updated Policy with a new “Last updated” date and, where appropriate, by other means. Please review it periodically.",
      },
    ],
  },
  {
    id: "contact",
    title: "Contact us",
    blocks: [
      {
        type: "p",
        text: `If you have questions about this Policy or our privacy practices, or to exercise your rights, contact our privacy team at ${siteConfig.privacyEmail} or by mail at ${siteConfig.legalName}, ${formattedAddress()}.`,
      },
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      description={`Your privacy matters. This policy explains what ${siteConfig.name} collects, why, and the choices and rights you have.`}
      updated={UPDATED}
      effective={EFFECTIVE}
      intro={[
        `We believe privacy is a feature, not an afterthought. This Policy describes the personal information we handle when you use ${siteConfig.name}, how we use and share it, and how you can exercise your rights.`,
      ]}
      sections={SECTIONS}
      contactEmail={siteConfig.privacyEmail}
    />
  );
}
