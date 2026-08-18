"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

/** Underlined tab links for an organization's sub-routes (active via pathname). */
export function OrgSubNav({ slug }: { slug: string }) {
  const pathname = usePathname();
  const base = `/dashboard/organizations/${slug}`;
  const tabs = [
    { label: "Overview", href: base, exact: true },
    { label: "Members", href: `${base}/members` },
    { label: "Billing", href: `${base}/billing` },
    { label: "Settings", href: `${base}/settings` },
  ];

  return (
    <nav
      aria-label="Organization sections"
      className="scrollbar-thin -mb-px flex gap-1 overflow-x-auto border-b border-border"
    >
      {tabs.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              active
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
