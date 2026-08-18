import { createMetadata } from "@/lib/seo";
import Link from "next/link";

import { siteConfig } from "@/lib/site";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { LegalTable } from "@/components/legal/legal-table";

const UPDATED = "2026-07-16";
const EFFECTIVE = "2026-07-16";

export const metadata = createMetadata({
  title: "Subprocessors",
  path: "/subprocessors",
  description: `The third-party subprocessors ${siteConfig.name} uses to provide the Service, what they do, and where they process data.`,
});

/**
 * The subprocessor list. These entries describe the *categories* of providers a
 * production SaaS typically relies on (hosting, database, auth, payments, email,
 * analytics). Replace the names, locations, and purposes with your actual vendors
 * before publishing.
 */
const SUBPROCESSORS: Array<{
  name: string;
  purpose: string;
  location: string;
  data: string;
}> = [
  {
    name: "Cloud hosting provider",
    purpose: "Application hosting, compute, and content delivery",
    location: "United States / EU",
    data: "All Service data in transit and at rest",
  },
  {
    name: "Managed database & storage",
    purpose: "Primary database and file/object storage",
    location: "United States / EU",
    data: "Account data, customer content, uploads",
  },
  {
    name: "Payment processor",
    purpose: "Subscription billing and payment processing",
    location: "United States",
    data: "Billing contact, transaction metadata (card data handled by the processor)",
  },
  {
    name: "Transactional email provider",
    purpose: "Sending verification, notification, and receipt emails",
    location: "United States",
    data: "Recipient name and email address, message content",
  },
  {
    name: "Product analytics provider",
    purpose: "Aggregate usage measurement (only with analytics consent)",
    location: "United States / EU",
    data: "Usage events, device and log data",
  },
  {
    name: "Error monitoring provider",
    purpose: "Application error and performance monitoring",
    location: "United States",
    data: "Diagnostic and log data, which may include identifiers",
  },
];

const SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {`To provide ${siteConfig.name} (the "Service"), we rely on a small number of trusted third parties that process personal data on our behalf. This page lists our current subprocessors and is referenced by our `}
            <Link href="/dpa">Data Processing Agreement</Link>
            {"."}
          </p>
        ),
      },
    ],
  },
  {
    id: "what-is-a-subprocessor",
    title: "What is a subprocessor?",
    blocks: [
      {
        type: "p",
        text: "A subprocessor is a third party we engage to process personal data in the course of delivering the Service — for example, our cloud host or email provider. We enter into data protection terms with each subprocessor that are no less protective than those in our DPA, and we remain responsible for their performance.",
      },
    ],
  },
  {
    id: "current-subprocessors",
    title: "Current subprocessors",
    blocks: [
      {
        type: "node",
        node: (
          <LegalTable
            caption="Current subprocessors used to provide the Service"
            headers={["Subprocessor", "Purpose", "Location", "Data processed"]}
            rows={SUBPROCESSORS.map((s) => [
              s.name,
              s.purpose,
              s.location,
              s.data,
            ])}
          />
        ),
      },
      {
        type: "p",
        text: "The categories above reflect the types of providers we use. Analytics and marketing providers only process data where you have given the corresponding cookie consent.",
      },
    ],
  },
  {
    id: "notification",
    title: "Notification of changes",
    blocks: [
      {
        type: "p",
        text: "We may update this list as our infrastructure evolves. When we add or replace a subprocessor that processes personal data, we will update this page and, where required by our DPA, provide advance notice so you have the opportunity to review the change.",
      },
      {
        type: "p",
        text: "You can subscribe to updates or request notification of subprocessor changes by contacting us using the details below.",
      },
    ],
  },
  {
    id: "objecting",
    title: "How to object",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {"If you have a reasonable, data-protection-related objection to a new subprocessor, contact us at "}
            <a href={`mailto:${siteConfig.privacyEmail}`}>{siteConfig.privacyEmail}</a>
            {" within the notice period. We will work with you in good faith to address the concern, and where we cannot, you may have the right to terminate the affected Service as described in our DPA."}
          </p>
        ),
      },
    ],
  },
];

export default function SubprocessorsPage() {
  return (
    <LegalPage
      title="Subprocessors"
      description={`The third parties that help us run ${siteConfig.name} — what each one does, where it operates, and what data it handles.`}
      updated={UPDATED}
      effective={EFFECTIVE}
      intro={[
        `Transparency about our supply chain is part of earning your trust. This page lists the subprocessors ${siteConfig.name} uses to deliver the Service and process personal data on your behalf.`,
      ]}
      sections={SECTIONS}
      contactEmail={siteConfig.privacyEmail}
    />
  );
}
