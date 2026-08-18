/**
 * Single source of truth for company / brand identity used across the marketing
 * site, legal pages, and transactional email. Framework-agnostic and free of any
 * server-only imports, so it is safe to import from Server *and* Client
 * Components alike (footer, legal pages, cookie banner).
 *
 * NOTE: The legal entity, address, contact emails, and jurisdiction below are
 * realistic **placeholders** for the starter. Replace them with your own details
 * (and have the legal documents reviewed by counsel) before going to production.
 * The `.example` email domain is reserved for documentation, so it is safe and
 * unmistakably generic until you swap it for your real domain.
 */

export const siteConfig = {
  /** Product / brand name shown in the UI. */
  name: "NextStarter",
  /** Registered legal entity that owns the service and enters into agreements. */
  legalName: "NextStarter, Inc.",
  /** Short tagline used in the footer and metadata. */
  tagline: "The production-shaped SaaS starter.",
  /** Longer description used for SEO metadata / social cards. */
  description:
    "A production-shaped SaaS starter built with Next.js 16 — authentication, teams, billing, admin, and more, ready to ship.",

  /** Canonical marketing domain (no protocol). */
  domain: "nextstarter.example",
  /** Canonical marketing URL. */
  url: "https://nextstarter.example",

  /** General support / contact inbox. */
  supportEmail: "support@nextstarter.example",
  /** Privacy & data-protection requests (Privacy Policy, DPA, data subject rights). */
  privacyEmail: "privacy@nextstarter.example",
  /** Legal notices (Terms, DPA execution, disputes). */
  legalEmail: "legal@nextstarter.example",
  /** Security disclosures / abuse reports (Acceptable Use Policy). */
  securityEmail: "security@nextstarter.example",

  /** Registered business address. */
  address: {
    line1: "123 Market Street, Suite 400",
    city: "San Francisco",
    region: "CA",
    postalCode: "94103",
    country: "United States",
  },

  /** Governing law for the Terms / DPA. */
  governingLaw: "State of California, United States",
  /** Venue for disputes. */
  jurisdiction:
    "the state and federal courts located in San Francisco County, California",

  /** EU/UK GDPR representative note (placeholder — set if you appoint one). */
  euRepresentative: null as string | null,
} as const;

/** One-line, comma-separated postal address for inline use in legal copy. */
export function formattedAddress(): string {
  const a = siteConfig.address;
  return `${a.line1}, ${a.city}, ${a.region} ${a.postalCode}, ${a.country}`;
}
