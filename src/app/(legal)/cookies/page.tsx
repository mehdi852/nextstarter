import { createMetadata } from "@/lib/seo";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site";
import { buttonVariants } from "@/components/ui/button";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { LegalTable } from "@/components/legal/legal-table";
import { CookiePreferencesLink } from "@/components/legal/cookie-preferences-link";

const UPDATED = "2026-07-16";
const EFFECTIVE = "2026-07-16";

export const metadata = createMetadata({
  title: "Cookie Policy",
  path: "/cookies",
  description: `How ${siteConfig.name} uses cookies and similar technologies, and how you can control them.`,
});

const SECTIONS: LegalSection[] = [
  {
    id: "what-are-cookies",
    title: "What are cookies?",
    blocks: [
      {
        type: "p",
        text: "Cookies are small text files that a website stores on your device. They are widely used to make websites work, to make them more efficient, and to provide reporting information. We also use similar technologies such as local storage and pixels; in this Policy we refer to all of them as “cookies”.",
      },
    ],
  },
  {
    id: "how-we-use",
    title: "How we use cookies",
    blocks: [
      {
        type: "p",
        text: "We use cookies to keep you signed in, remember your preferences (such as your theme and cookie choices), keep the Service secure, and understand how the Service is used so we can improve it. Some cookies are essential; others are optional and only set with your consent.",
      },
    ],
  },
  {
    id: "categories",
    title: "Categories of cookies we use",
    blocks: [
      {
        type: "node",
        node: (
          <LegalTable
            caption="Categories of cookies used by the Service"
            headers={["Category", "Purpose", "Examples", "Duration"]}
            rows={[
              [
                "Strictly necessary",
                "Enable core functions like authentication, security, load balancing, and remembering your cookie choices. Always on.",
                "Session token, CSRF token, cookie_consent",
                "Session to 1 year",
              ],
              [
                "Analytics",
                "Help us measure and improve the Service by understanding aggregate usage and performance. Optional.",
                "Product analytics, page metrics",
                "Up to 2 years",
              ],
              [
                "Marketing",
                "Measure campaign performance and show more relevant messaging, sometimes via advertising partners. Optional.",
                "Attribution, advertising pixels",
                "Up to 1 year",
              ],
            ]}
          />
        ),
      },
      {
        type: "p",
        text: "Strictly necessary cookies do not require consent because the Service cannot function without them. Analytics and marketing cookies are only set after you opt in.",
      },
    ],
  },
  {
    id: "manage",
    title: "Managing your preferences",
    blocks: [
      {
        type: "p",
        text: "You can change your cookie choices at any time. Use the button below (also available as “Cookie preferences” in the site footer) to reopen the preferences panel and grant or withdraw consent by category.",
      },
      {
        type: "node",
        node: (
          <p className="my-6">
            <CookiePreferencesLink
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "text-foreground",
              )}
            >
              Manage cookie preferences
            </CookiePreferencesLink>
          </p>
        ),
      },
      {
        type: "p",
        text: "You can also control cookies through your browser settings — most browsers let you block or delete cookies. Note that blocking strictly necessary cookies may cause parts of the Service to stop working.",
      },
    ],
  },
  {
    id: "third-party",
    title: "Third-party cookies",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {"Some cookies are set by third parties that provide services to us, such as analytics and payment providers. Those parties process data under their own privacy policies. The providers we use are listed on our "}
            <Link href="/subprocessors">Subprocessors</Link>
            {" page."}
          </p>
        ),
      },
    ],
  },
  {
    id: "do-not-track",
    title: "Do Not Track",
    blocks: [
      {
        type: "p",
        text: "Because there is no common industry standard for “Do Not Track” signals, we do not currently respond to them. Where required by law, we honor Global Privacy Control signals as an opt-out of the sale or sharing of personal information.",
      },
    ],
  },
  {
    id: "changes",
    title: "Changes to this Policy",
    blocks: [
      {
        type: "node",
        node: (
          <p>
            {"We may update this Cookie Policy as our practices change. Material changes will be reflected by a new “Last updated” date, and where appropriate we will ask for renewed consent. This Policy should be read together with our "}
            <Link href="/privacy">Privacy Policy</Link>
            {"."}
          </p>
        ),
      },
    ],
  },
  {
    id: "contact",
    title: "Contact us",
    blocks: [
      {
        type: "p",
        text: `Questions about our use of cookies? Contact us at ${siteConfig.privacyEmail}.`,
      },
    ],
  },
];

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookie Policy"
      description="What cookies are, how we use them, and how to control them — including a one-click way to manage your preferences."
      updated={UPDATED}
      effective={EFFECTIVE}
      intro={[
        `This Cookie Policy explains how ${siteConfig.name} uses cookies and similar technologies, the categories we use, and how you can accept or reject the optional ones.`,
      ]}
      sections={SECTIONS}
      contactEmail={siteConfig.privacyEmail}
    />
  );
}
