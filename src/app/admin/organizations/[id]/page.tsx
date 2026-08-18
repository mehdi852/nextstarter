import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard, Users as UsersIcon } from "lucide-react";

import { requireAdmin } from "@/lib/dal";
import { getAdminOrganization } from "@/lib/admin";
import { formatDate, formatNumber } from "@/lib/utils";
import {
  orgRoleBadgeVariant,
  orgRoleLabel,
} from "@/lib/validations/organization";
import {
  planBadgeVariant,
  subscriptionStatusBadgeVariant,
  subscriptionStatusLabel,
  userStatusBadgeVariant,
  userStatusLabel,
} from "@/lib/validations/admin";
import { OrgDeleteDialog } from "@/components/admin/org-delete-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Organization detail" };

export default async function AdminOrganizationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const org = await getAdminOrganization(id);
  if (!org) notFound();

  const subscription = org.subscriptions[0] ?? null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/admin/organizations"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to organizations
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <Avatar size="lg" src={org.image} name={org.name} />
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {org.name}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            /{org.slug} · {formatNumber(org._count.memberships)} members ·{" "}
            {formatNumber(org._count.posts)} posts
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Members */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <UsersIcon className="size-4 text-muted-foreground" />
                <CardTitle>Members ({org._count.memberships})</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {org.memberships.length === 0 ? (
                <p className="py-2 text-sm text-muted-foreground">No members.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {org.memberships.map((m) => {
                    const name = m.user.name ?? m.user.email;
                    return (
                      <li key={m.id} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                        <Avatar size="sm" src={m.user.image} name={name} />
                        <Link
                          href={`/admin/users/${m.user.id}`}
                          className="min-w-0 flex-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <p className="truncate text-sm font-medium text-foreground hover:underline">
                            {name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {m.user.email} · Joined {formatDate(m.createdAt)}
                          </p>
                        </Link>
                        {m.user.status !== "ACTIVE" ? (
                          <Badge variant={userStatusBadgeVariant(m.user.status)}>
                            {userStatusLabel(m.user.status)}
                          </Badge>
                        ) : null}
                        <Badge variant={orgRoleBadgeVariant(m.role)}>
                          {orgRoleLabel(m.role)}
                        </Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Subscription */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CreditCard className="size-4 text-muted-foreground" />
                <CardTitle>Subscription</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {!subscription ? (
                <p className="py-2 text-sm text-muted-foreground">
                  No subscription — this team is on the Free plan.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={planBadgeVariant(subscription.plan)}>
                    {subscription.plan}
                  </Badge>
                  <Badge variant={subscriptionStatusBadgeVariant(subscription.status)}>
                    {subscriptionStatusLabel(subscription.status)}
                  </Badge>
                  {subscription.currentPeriodEnd ? (
                    <span className="text-sm text-muted-foreground">
                      {subscription.cancelAtPeriodEnd ? "Cancels" : "Renews"}{" "}
                      {formatDate(subscription.currentPeriodEnd)}
                    </span>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Meta + danger */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0 text-sm">
              <Meta label="Organization ID" value={<code className="text-xs">{org.id}</code>} />
              <Meta label="Slug" value={`/${org.slug}`} />
              <Meta
                label="Stripe customer"
                value={
                  org.stripeCustomerId ? (
                    <code className="text-xs">{org.stripeCustomerId}</code>
                  ) : (
                    "None"
                  )
                }
              />
              <Meta label="Invitations" value={formatNumber(org._count.invitations)} />
              <Meta label="Created" value={formatDate(org.createdAt)} />
            </CardContent>
          </Card>

          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className="text-destructive">Danger zone</CardTitle>
              <CardDescription>
                Permanently delete this organization and all of its data.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <OrgDeleteDialog
                organizationId={org.id}
                name={org.name}
                slug={org.slug}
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
