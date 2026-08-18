import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CreditCard,
  FileText,
  Flag,
  KeyRound,
  ShieldCheck,
} from "lucide-react";

import { requireAdmin } from "@/lib/dal";
import { getAdminUser } from "@/lib/admin";
import { formatDate, formatNumber } from "@/lib/utils";
import {
  orgRoleBadgeVariant,
  orgRoleLabel,
} from "@/lib/validations/organization";
import {
  planBadgeVariant,
  platformRoleBadgeVariant,
  platformRoleLabel,
  subscriptionStatusBadgeVariant,
  subscriptionStatusLabel,
  userStatusBadgeVariant,
  userStatusLabel,
} from "@/lib/validations/admin";
import { UserManagePanel } from "@/components/admin/user-manage-panel";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "User detail" };

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdmin();
  const { id } = await params;
  const user = await getAdminUser(id);
  if (!user) notFound();

  const displayName = user.name ?? user.email;
  const providers = user.accounts.map((a) => a.provider);
  const isSelf = admin.id === user.id;

  const stats = [
    { label: "Posts", value: user._count.posts, icon: FileText },
    { label: "Reports made", value: user._count.reportsMade, icon: Flag },
    { label: "Audit actions", value: user._count.auditLogs, icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to users
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <Avatar size="lg" src={user.image} name={displayName} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
              {displayName}
            </h1>
            <Badge variant={platformRoleBadgeVariant(user.role)}>
              {platformRoleLabel(user.role)}
            </Badge>
            <Badge variant={userStatusBadgeVariant(user.status)}>
              {userStatusLabel(user.status)}
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Identity */}
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 pt-0 sm:grid-cols-2">
              <Detail label="User ID" value={<code className="text-xs">{user.id}</code>} />
              <Detail
                label="Email verified"
                value={user.emailVerified ? formatDate(user.emailVerified) : "Not verified"}
              />
              <Detail
                label="Sign-in methods"
                value={
                  providers.length
                    ? providers.map((p) => (
                        <Badge key={p} variant="outline" className="mr-1 capitalize">
                          {p}
                        </Badge>
                      ))
                    : "Password only"
                }
              />
              <Detail
                label="Stripe customer"
                value={
                  user.stripeCustomerId ? (
                    <code className="text-xs">{user.stripeCustomerId}</code>
                  ) : (
                    "None"
                  )
                }
              />
              <Detail
                label="Joined"
                value={
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-muted-foreground" />
                    {formatDate(user.createdAt)}
                  </span>
                }
              />
              {user.suspendedUntil ? (
                <Detail
                  label="Suspended until"
                  value={formatDate(user.suspendedUntil)}
                />
              ) : null}
              {user.bannedAt ? (
                <Detail label="Banned at" value={formatDate(user.bannedAt)} />
              ) : null}
              {user.deletedAt ? (
                <Detail label="Deleted at" value={formatDate(user.deletedAt)} />
              ) : null}
            </CardContent>
          </Card>

          {/* Activity */}
          <section className="grid grid-cols-3 gap-4">
            {stats.map(({ label, value, icon: Icon }) => (
              <Card key={label} className="gap-0">
                <CardContent className="flex items-center gap-3 p-4">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4">
                    <Icon />
                  </span>
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="font-display text-lg font-semibold tabular-nums">
                      {formatNumber(value)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </section>

          {/* Memberships */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="size-4 text-muted-foreground" />
                <CardTitle>Organizations</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {user.memberships.length === 0 ? (
                <p className="py-2 text-sm text-muted-foreground">
                  Not a member of any organization.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {user.memberships.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <Avatar size="xs" src={m.organization.image} name={m.organization.name} />
                      <Link
                        href={`/admin/organizations/${m.organization.id}`}
                        className="min-w-0 flex-1 truncate text-sm font-medium text-foreground hover:underline"
                      >
                        {m.organization.name}
                      </Link>
                      <Badge variant={orgRoleBadgeVariant(m.role)}>
                        {orgRoleLabel(m.role)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Subscriptions */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CreditCard className="size-4 text-muted-foreground" />
                <CardTitle>Subscriptions</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {user.subscriptions.length === 0 ? (
                <p className="py-2 text-sm text-muted-foreground">
                  No subscription history.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {user.subscriptions.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center gap-2 py-2.5 first:pt-0 last:pb-0">
                      <Badge variant={planBadgeVariant(s.plan)}>{s.plan}</Badge>
                      <Badge variant={subscriptionStatusBadgeVariant(s.status)}>
                        {subscriptionStatusLabel(s.status)}
                      </Badge>
                      {s.currentPeriodEnd ? (
                        <span className="text-xs text-muted-foreground">
                          Renews {formatDate(s.currentPeriodEnd)}
                        </span>
                      ) : null}
                      {s.stripeSubscriptionId ? (
                        <code className="ml-auto flex items-center gap-1 text-[10px] text-muted-foreground">
                          <KeyRound className="size-3" />
                          {s.stripeSubscriptionId}
                        </code>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Manage */}
        <div className="lg:col-span-1">
          <Card className="lg:sticky lg:top-20">
            <CardHeader>
              <CardTitle>Manage</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <UserManagePanel
                userId={user.id}
                email={user.email}
                currentRole={user.role}
                currentStatus={user.status}
                isSelf={isSelf}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="break-words text-sm text-foreground">{value}</div>
    </div>
  );
}
