import Link from "next/link";
import { ArrowRight, Clock, LifeBuoy, Mail, ShieldCheck } from "lucide-react";

import { siteConfig } from "@/lib/site";
import { getCurrentUser } from "@/lib/dal";
import { createMetadata } from "@/lib/seo";
import { Section } from "@/components/marketing/section";
import { ContactForm } from "./contact-form";

export const metadata = createMetadata({
  title: "Contact",
  path: "/contact",
  description: `Get in touch with the ${siteConfig.name} team. Questions about the product, your account, billing, or a partnership — we're happy to help.`,
});

const HELP_LINKS: Array<{ label: string; href: string; description: string }> = [
  {
    label: "Browse the FAQ",
    href: "/faq",
    description: "Quick answers on setup, billing, security, and more.",
  },
  {
    label: "Visit the help center",
    href: "/help",
    description: "Guides and the fastest way to reach the right place.",
  },
  {
    label: "Compare plans",
    href: "/pricing",
    description: "See what's included on each tier before you reach out.",
  },
];

export default async function ContactPage() {
  const user = await getCurrentUser();

  return (
    <Section className="py-16 md:py-24">
      <div className="mx-auto max-w-5xl">
        <div className="max-w-2xl">
          <p className="eyebrow text-primary">Contact</p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Get in touch
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground text-pretty">
            Have a question, need a hand, or want to talk through your use case?
            Send us a message and a real person will get back to you — usually
            within one business day.
          </p>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-5 lg:gap-14">
          {/* Form */}
          <div className="lg:col-span-3">
            <ContactForm
              defaultName={user?.name ?? ""}
              defaultEmail={user?.email ?? ""}
            />
          </div>

          {/* Support sidebar */}
          <aside className="space-y-8 lg:col-span-2">
            <div className="space-y-4">
              <InfoRow
                icon={<Mail className="size-5" aria-hidden="true" />}
                title="Email us directly"
              >
                <a
                  href={`mailto:${siteConfig.supportEmail}`}
                  className="text-brand-600 hover:underline dark:text-brand-400"
                >
                  {siteConfig.supportEmail}
                </a>
              </InfoRow>
              <InfoRow
                icon={<Clock className="size-5" aria-hidden="true" />}
                title="Response time"
              >
                Typically within one business day, Monday to Friday.
              </InfoRow>
              <InfoRow
                icon={<ShieldCheck className="size-5" aria-hidden="true" />}
                title="Security &amp; privacy"
              >
                Report a vulnerability at{" "}
                <a
                  href={`mailto:${siteConfig.securityEmail}`}
                  className="text-brand-600 hover:underline dark:text-brand-400"
                >
                  {siteConfig.securityEmail}
                </a>
                .
              </InfoRow>
            </div>

            <div className="rounded-xl border bg-muted/30 p-5">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <LifeBuoy className="size-4 text-primary" aria-hidden="true" />
                Prefer to self-serve?
              </div>
              <ul className="mt-4 space-y-3">
                {HELP_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group flex items-start gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ArrowRight
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="text-sm font-medium text-foreground group-hover:underline">
                          {link.label}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {link.description}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </Section>
  );
}

function InfoRow({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3.5">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
        {icon}
      </span>
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}
