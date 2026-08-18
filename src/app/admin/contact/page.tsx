import type { Metadata } from "next";
import { Inbox, MailCheck, MailWarning } from "lucide-react";

import { requireAdmin } from "@/lib/dal";
import { contactStatusCounts, listContactMessages } from "@/lib/admin";
import { formatNumber } from "@/lib/utils";
import {
  CONTACT_STATUSES,
  contactStatusLabel,
} from "@/lib/validations/admin";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { ContactTable } from "@/components/admin/contact-table";
import {
  StatusFilter,
  type StatusFilterOption,
} from "@/components/admin/status-filter";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { ContactStatus } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Contact" };

function coerceStatus(value: string | undefined): ContactStatus | undefined {
  return value && (CONTACT_STATUSES as readonly string[]).includes(value)
    ? (value as ContactStatus)
    : undefined;
}

export default async function AdminContactPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const { status: statusParam } = await searchParams;
  const status = coerceStatus(statusParam);

  const [counts, messages] = await Promise.all([
    contactStatusCounts(),
    listContactMessages(status),
  ]);

  const filterOptions: StatusFilterOption[] = [
    { value: "", label: "All", count: counts.ALL ?? 0 },
    ...CONTACT_STATUSES.map((s) => ({
      value: s,
      label: contactStatusLabel(s),
      count: counts[s] ?? 0,
    })),
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Admin"
        title="Contact inbox"
        description="Support and sales messages from the contact form."
      />

      <Alert variant="info" icon={<Inbox />}>
        <AlertTitle>Replying to messages</AlertTitle>
        <AlertDescription>
          Open a message to reply by email — sending marks the thread responded
          and notifies registered senders in-app. While{" "}
          <code>RESEND_API_KEY</code> is unset, replies and auto-acknowledgements
          are logged to the server console instead of delivered.
        </AlertDescription>
      </Alert>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total" value={formatNumber(counts.ALL ?? 0)} icon={Inbox} />
        <StatCard
          label="New"
          value={formatNumber(counts.NEW ?? 0)}
          icon={MailWarning}
          accent={(counts.NEW ?? 0) > 0 ? "brand" : "muted"}
        />
        <StatCard
          label="Responded"
          value={formatNumber(counts.RESPONDED ?? 0)}
          icon={MailCheck}
          accent="success"
        />
        <StatCard
          label="Spam"
          value={formatNumber(counts.SPAM ?? 0)}
          icon={MailWarning}
        />
      </section>

      <StatusFilter
        basePath="/admin/contact"
        options={filterOptions}
        current={statusParam ?? ""}
      />

      <ContactTable messages={messages} />
    </div>
  );
}
