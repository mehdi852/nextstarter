import { createMetadata } from "@/lib/seo";
import Link from "next/link";

import { siteConfig } from "@/lib/site";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";

const UPDATED = "2026-07-16";
const EFFECTIVE = "2026-07-16";

export const metadata = createMetadata({
  title: "Acceptable Use Policy",
  path: "/acceptable-use",
  description: `The rules for acceptable use of ${siteConfig.name} — what you may not do with the Service.`,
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
            {`This Acceptable Use Policy (the "AUP") describes activities that are prohibited when using ${siteConfig.name} (the "Service"). It is part of, and incorporated into, our `}
            <Link href="/terms">Terms of Service</Link>
            {". By using the Service, you agree to this AUP and are responsible for the activity of everyone you allow to use your account."}
          </p>
        ),
      },
      {
        type: "p",
        text: "We may update this AUP as threats and abuse patterns evolve. The most current version always applies.",
      },
    ],
  },
  {
    id: "prohibited-activities",
    title: "Prohibited activities",
    blocks: [
      { type: "p", text: "You may not use the Service to:" },
      {
        type: "ul",
        items: [
          "Violate any law, regulation, or third-party right, or promote illegal activity.",
          "Infringe intellectual property or misappropriate trade secrets or confidential information.",
          "Engage in fraud, phishing, deceptive practices, or impersonation of any person or entity.",
          "Harass, threaten, defame, or harm others, or facilitate such conduct.",
          "Collect or harvest personal data without a lawful basis or valid consent.",
        ],
      },
    ],
  },
  {
    id: "prohibited-content",
    title: "Prohibited content",
    blocks: [
      { type: "p", text: "You may not upload, store, or transmit content that:" },
      {
        type: "ul",
        items: [
          "Is unlawful, defamatory, obscene, or that sexually exploits or endangers minors.",
          "Contains malware, ransomware, or other malicious or harmful code.",
          "Incites violence or hatred against individuals or groups.",
          "Violates the privacy or publicity rights of others.",
        ],
      },
    ],
  },
  {
    id: "security",
    title: "Security and integrity",
    blocks: [
      { type: "p", text: "You may not attempt to compromise the security or integrity of the Service or any network or system. Prohibited actions include:" },
      {
        type: "ul",
        items: [
          "Accessing data or accounts that are not yours, or probing for vulnerabilities without authorization.",
          "Circumventing authentication, rate limits, usage quotas, or access controls.",
          "Reverse engineering, decompiling, or scraping the Service except as permitted by law.",
          "Interfering with or disrupting the Service, for example via denial-of-service attacks.",
        ],
      },
      {
        type: "node",
        node: (
          <p>
            {"If you discover a security vulnerability, please report it responsibly to "}
            <a href={`mailto:${siteConfig.securityEmail}`}>{siteConfig.securityEmail}</a>
            {" and give us a reasonable opportunity to address it before public disclosure."}
          </p>
        ),
      },
    ],
  },
  {
    id: "network-abuse",
    title: "Network abuse and messaging",
    blocks: [
      {
        type: "ul",
        items: [
          "Do not send spam, unsolicited bulk messaging, or messages that violate anti-spam laws such as CAN-SPAM, CASL, or GDPR.",
          "Do not forge headers or misrepresent the origin of any message sent through the Service.",
          "Do not distribute mailing lists obtained without consent, or contact recipients who have opted out.",
          "Maintain a low complaint and bounce rate; excessive rates may lead to suspension.",
        ],
      },
    ],
  },
  {
    id: "automated-use",
    title: "APIs, automation, and fair use",
    blocks: [
      {
        type: "p",
        text: "If we provide an API, you must use it within the documented rate limits and only in ways that do not degrade the Service for others. Automated access must identify itself accurately and respect quotas. We may throttle, suspend, or revoke access that we reasonably determine to be abusive or excessive.",
      },
    ],
  },
  {
    id: "enforcement",
    title: "Enforcement and consequences",
    blocks: [
      {
        type: "p",
        text: "We may investigate suspected violations of this AUP. Where we reasonably believe a violation has occurred, we may remove or disable content, throttle usage, suspend or terminate accounts, and cooperate with law enforcement. Where practicable and lawful, we will give notice, but we may act immediately to protect the Service, our users, or third parties.",
      },
    ],
  },
  {
    id: "reporting",
    title: "Reporting violations",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {"To report a violation of this AUP or abusive content, contact us at "}
            <a href={`mailto:${siteConfig.securityEmail}`}>{siteConfig.securityEmail}</a>
            {" with enough detail for us to investigate, such as URLs, account identifiers, and timestamps."}
          </p>
        ),
      },
    ],
  },
];

export default function AcceptableUsePage() {
  return (
    <LegalPage
      title="Acceptable Use Policy"
      description={`Using ${siteConfig.name} comes with a short list of things you must not do. This policy keeps the Service safe, reliable, and lawful for everyone.`}
      updated={UPDATED}
      effective={EFFECTIVE}
      intro={[
        `This policy sets out the activities and content that are not permitted on ${siteConfig.name}. It exists to protect our users, our infrastructure, and the wider internet from abuse.`,
      ]}
      sections={SECTIONS}
      contactEmail={siteConfig.securityEmail}
    />
  );
}
