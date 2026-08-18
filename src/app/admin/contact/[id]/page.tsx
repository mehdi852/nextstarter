import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireAdmin } from "@/lib/dal";
import { getContactMessage } from "@/lib/admin";
import { formatDate } from "@/lib/utils";
import {
  contactStatusBadgeVariant,
  contactStatusLabel,
} from "@/lib/validations/admin";
import { ContactStatusActions } from "@/components/admin/contact-status-actions";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Message" };

export default async function AdminContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const message = await getContactMessage(id);
  if (!message) notFound();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/admin/contact"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to inbox
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {message.subject || "(no subject)"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            From {message.name} · {formatDate(message.createdAt, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </p>
        </div>
        <Badge variant={contactStatusBadgeVariant(message.status)}>
          {contactStatusLabel(message.status)}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Message</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="whitespace-pre-wrap break-words text-sm text-foreground">
                {message.message}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sender</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0 text-sm">
              <div className="flex items-center gap-2.5">
                <Avatar size="sm" src={message.user?.image} name={message.name} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {message.name}
                  </p>
                  <a
                    href={`mailto:${message.email}`}
                    className="truncate text-xs text-muted-foreground hover:underline"
                  >
                    {message.email}
                  </a>
                </div>
              </div>
              {message.user ? (
                <Meta
                  label="Account"
                  value={
                    <Link
                      href={`/admin/users/${message.user.id}`}
                      className="text-brand-600 hover:underline dark:text-brand-400"
                    >
                      View user
                    </Link>
                  }
                />
              ) : (
                <Meta label="Account" value="Guest (not signed in)" />
              )}
              {message.respondedBy ? (
                <Meta
                  label="Responded by"
                  value={`${message.respondedBy.name ?? message.respondedBy.email}${
                    message.respondedAt ? ` · ${formatDate(message.respondedAt)}` : ""
                  }`}
                />
              ) : null}
              {message.ip ? <Meta label="IP" value={<code className="text-xs">{message.ip}</code>} /> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <ContactStatusActions
                id={message.id}
                email={message.email}
                subject={message.subject}
                currentStatus={message.status}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words text-right text-foreground">{value}</span>
    </div>
  );
}
