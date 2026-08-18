import { createMetadata } from "@/lib/seo";
import Link from "next/link";

import { siteConfig, formattedAddress } from "@/lib/site";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";

const UPDATED = "2026-07-16";
const EFFECTIVE = "2026-07-16";

export const metadata = createMetadata({
  title: "Data Processing Agreement",
  path: "/dpa",
  description: `The Data Processing Agreement (DPA) governing ${siteConfig.name}'s processing of personal data on your behalf.`,
});

const SECTIONS: LegalSection[] = [
  {
    id: "introduction",
    title: "Introduction and scope",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {`This Data Processing Agreement ("DPA") forms part of the `}
            <Link href="/terms">Terms of Service</Link>
            {` between you ("Customer") and ${siteConfig.legalName} ("${siteConfig.name}") and applies where we process personal data on your behalf in providing the Service. In the event of a conflict, this DPA controls over the Terms with respect to the processing of personal data.`}
          </p>
        ),
      },
      {
        type: "p",
        text: "This DPA reflects the parties’ agreement on the processing of personal data in accordance with applicable data protection laws, including the EU and UK General Data Protection Regulation (“GDPR”) and the California Consumer Privacy Act (“CCPA/CPRA”).",
      },
    ],
  },
  {
    id: "definitions",
    title: "Definitions",
    blocks: [
      {
        type: "ul",
        items: [
          "“Personal data”, “controller”, “processor”, “data subject”, and “processing” have the meanings given in the GDPR.",
          "“Customer Personal Data” means personal data contained within Customer Content that we process on Customer’s behalf.",
          "“Subprocessor” means a third party engaged by us to process Customer Personal Data.",
          "“Applicable Data Protection Laws” means all laws and regulations applicable to the processing of Customer Personal Data under this DPA.",
        ],
      },
    ],
  },
  {
    id: "roles",
    title: "Roles of the parties",
    blocks: [
      {
        type: "p",
        text: "For Customer Personal Data, Customer is the controller (or a processor acting on behalf of a third-party controller) and we are the processor (or subprocessor). Each party will comply with its obligations under Applicable Data Protection Laws. Customer is responsible for the accuracy and lawfulness of the Customer Personal Data and for having an appropriate legal basis to provide it to us.",
      },
      {
        type: "p",
        text: "With respect to the CCPA/CPRA, we act as a “service provider” and will not sell or share Customer Personal Data, or retain, use, or disclose it for any purpose other than performing the Service or as permitted by law.",
      },
    ],
  },
  {
    id: "processing-details",
    title: "Details of processing (Annex I)",
    blocks: [
      { type: "h3", text: "Subject matter and duration" },
      {
        type: "p",
        text: "The subject matter is the provision of the Service. Processing continues for the term of the Terms and until deletion of Customer Personal Data in accordance with this DPA.",
      },
      { type: "h3", text: "Nature and purpose" },
      {
        type: "p",
        text: "We process Customer Personal Data to host, operate, secure, support, and provide the Service, and to follow Customer’s documented instructions.",
      },
      { type: "h3", text: "Categories of data subjects" },
      {
        type: "ul",
        items: [
          "Customer’s users, administrators, and personnel.",
          "Customer’s own customers and end users whose data Customer submits to the Service.",
        ],
      },
      { type: "h3", text: "Categories of personal data" },
      {
        type: "ul",
        items: [
          "Identity and contact data (such as names and email addresses).",
          "Account and profile data.",
          "Usage, log, and device data generated through use of the Service.",
          "Any other personal data Customer chooses to submit as Customer Content.",
        ],
      },
      {
        type: "p",
        text: "Customer should not submit special categories of personal data unless expressly agreed, and remains responsible for any such data it chooses to process through the Service.",
      },
    ],
  },
  {
    id: "processor-obligations",
    title: "Our processing obligations",
    blocks: [
      {
        type: "ul",
        items: [
          "Process Customer Personal Data only on Customer’s documented instructions, including as set out in the Terms and this DPA, unless required by law (in which case we will inform Customer where permitted).",
          "Ensure that personnel authorized to process Customer Personal Data are bound by appropriate confidentiality obligations.",
          "Implement and maintain appropriate technical and organizational security measures (see Annex II).",
          "Assist Customer, taking into account the nature of processing, in fulfilling its obligations to respond to data subject requests and to ensure security, breach notification, and data protection impact assessments.",
        ],
      },
    ],
  },
  {
    id: "security-measures",
    title: "Security measures (Annex II)",
    blocks: [
      {
        type: "p",
        text: "We maintain a security program with technical and organizational measures appropriate to the risk, including:",
      },
      {
        type: "ul",
        items: [
          "Encryption of Customer Personal Data in transit and, where appropriate, at rest.",
          "Access controls following least-privilege principles, with authentication and role-based authorization.",
          "Network security, logging, and monitoring to detect and respond to threats.",
          "Regular patching, backups, and resilience measures to preserve availability and integrity.",
          "Personnel security, confidentiality obligations, and security awareness practices.",
        ],
      },
    ],
  },
  {
    id: "subprocessing",
    title: "Subprocessing",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {"Customer provides general authorization for us to engage Subprocessors to process Customer Personal Data. We maintain a current list of Subprocessors on our "}
            <Link href="/subprocessors">Subprocessors</Link>
            {" page and will impose data protection obligations on each Subprocessor that are no less protective than those in this DPA. We remain responsible for our Subprocessors’ performance."}
          </p>
        ),
      },
      {
        type: "p",
        text: "We will give Customer notice of the addition or replacement of a Subprocessor, and Customer may object on reasonable data protection grounds as described on that page.",
      },
    ],
  },
  {
    id: "data-subject-rights",
    title: "Data subject rights",
    blocks: [
      {
        type: "p",
        text: "Taking into account the nature of the processing, we will assist Customer by appropriate technical and organizational measures, insofar as possible, to respond to requests from data subjects exercising their rights under Applicable Data Protection Laws. If we receive such a request directly, we will, where legally permitted, direct the data subject to Customer.",
      },
    ],
  },
  {
    id: "breach-notification",
    title: "Personal data breach notification",
    blocks: [
      {
        type: "p",
        text: "We will notify Customer without undue delay after becoming aware of a personal data breach affecting Customer Personal Data, and will provide information reasonably available to us to help Customer meet its own notification obligations. Our notification is not an acknowledgment of fault or liability.",
      },
    ],
  },
  {
    id: "transfers",
    title: "International data transfers",
    blocks: [
      {
        type: "p",
        text: "Where our provision of the Service involves transferring Customer Personal Data across borders, including out of the EEA, UK, or Switzerland, we rely on a valid transfer mechanism such as the European Commission’s Standard Contractual Clauses (and the UK Addendum where applicable), which are incorporated into this DPA by reference where required.",
      },
    ],
  },
  {
    id: "audit",
    title: "Audit rights",
    blocks: [
      {
        type: "p",
        text: "We will make available to Customer information reasonably necessary to demonstrate compliance with this DPA, and will allow for and contribute to audits, including inspections, conducted by Customer or an auditor mandated by Customer. To minimize disruption, we may satisfy audit requests by providing relevant certifications, reports, or a summary of controls, and audits will be conducted on reasonable prior notice, during business hours, and subject to confidentiality.",
      },
    ],
  },
  {
    id: "return-deletion",
    title: "Return and deletion of data",
    blocks: [
      {
        type: "p",
        text: "On termination or expiry of the Service, and at Customer’s choice, we will delete or return Customer Personal Data, and delete existing copies unless retention is required by law. Customer may export Customer Content during the term and for a limited period after termination, after which the data may be irretrievably deleted.",
      },
    ],
  },
  {
    id: "liability-term",
    title: "Liability, term, and execution",
    blocks: [
      {
        type: "p",
        text: "Each party’s liability under this DPA is subject to the limitations and exclusions of liability set out in the Terms. This DPA takes effect when Customer accepts the Terms and remains in effect for as long as we process Customer Personal Data.",
      },
      {
        type: "p",
        text: `If your organization requires a countersigned copy of this DPA, contact us at ${siteConfig.privacyEmail} or ${siteConfig.legalEmail}. Our registered address is ${siteConfig.legalName}, ${formattedAddress()}.`,
      },
    ],
  },
];

export default function DpaPage() {
  return (
    <LegalPage
      title="Data Processing Agreement"
      description={`When ${siteConfig.name} processes personal data on your behalf, this DPA sets out how — including security measures, subprocessors, and international transfers.`}
      updated={UPDATED}
      effective={EFFECTIVE}
      intro={[
        `This DPA governs our processing of personal data that you entrust to ${siteConfig.name} as your processor. It is designed to meet the requirements of the GDPR and other data protection laws.`,
      ]}
      sections={SECTIONS}
      contactEmail={siteConfig.privacyEmail}
    />
  );
}
