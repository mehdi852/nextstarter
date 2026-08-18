import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  CreditCard,
  DollarSign,
  Mail,
  ScrollText,
  ShieldAlert,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";

import { requireAdmin } from "@/lib/dal";
import { getAdminOverview } from "@/lib/admin";
import { formatUSD } from "@/lib/plans";
import { cn, formatDate, formatNumber } from "@/lib/utils";
import {
  platformRoleBadgeVariant,
  platformRoleLabel,
} from "@/lib/validations/admin";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { SignupsChart } from "@/components/admin/signups-chart";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  await requireAdmin();
  const overview = await getAdminOverview();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Admin"
        title="Overview"
        description="Platform health at a glance — users, revenue, and recent activity."
      />

      {/* Primary metrics */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Users"
          value={formatNumber(overview.totalUsers)}
          hint={`${formatNumber(overview.activeUsers)} active`}
          icon={Users}
          href="/admin/users"
        />
        <StatCard
          label="MRR"
          value={formatUSD(overview.mrrUsd)}
          hint={`${formatUSD(overview.arrUsd)} ARR`}
          icon={DollarSign}
          accent="success"
          href="/admin/subscriptions"
        />
        <StatCard
          label="Active subscriptions"
          value={formatNumber(overview.activeSubscriptions)}
          hint="Paying customers"
          icon={CreditCard}
          href="/admin/subscriptions"
        />
        <StatCard
          label="Organizations"
          value={formatNumber(overview.organizationCount)}
          hint="Teams"
          icon={Building2}
          href="/admin/organizations"
        />
      </section>

      {/* Chart + operations */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-brand-500" />
              <CardTitle>New sign-ups</CardTitle>
            </div>
            <CardDescription>
              {formatNumber(overview.newUsers30d)} new users in the last 30 days.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SignupsChart data={overview.signups} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Needs attention</CardTitle>
            <CardDescription>Operational queues.</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="space-y-1">
              <OpsRow
                icon={ShieldAlert}
                label="Open reports"
                value={overview.openReports}
                href="/moderation"
                highlight={overview.openReports > 0}
              />
              <OpsRow
                icon={Mail}
                label="New messages"
                value={overview.newContactMessages}
                href="/admin/contact"
                highlight={overview.newContactMessages > 0}
              />
              <OpsRow
                icon={UserPlus}
                label="New sign-ups (30d)"
                value={overview.newUsers30d}
                href="/admin/users"
              />
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent sign-ups</CardTitle>
            <CardDescription>The newest accounts.</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {overview.recentUsers.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No users yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {overview.recentUsers.map((u) => {
                  const displayName = u.name ?? u.email;
                  return (
                    <li key={u.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <Avatar size="sm" src={u.image} name={displayName} />
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="min-w-0 flex-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <p className="truncate text-sm font-medium text-foreground hover:underline">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {u.email}
                        </p>
                      </Link>
                      <Badge variant={platformRoleBadgeVariant(u.role)}>
                        {platformRoleLabel(u.role)}
                      </Badge>
                      <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
                        {formatDate(u.createdAt)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ScrollText className="size-4 text-muted-foreground" />
              <CardTitle>Recent activity</CardTitle>
            </div>
            <CardDescription>
              Latest admin &amp; system actions.{" "}
              <Link href="/admin/audit" className="underline underline-offset-2">
                View all
              </Link>
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {overview.recentAudit.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No activity yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {overview.recentAudit.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <code className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                      {entry.action}
                    </code>
                    <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                      {entry.actor?.email ?? "system"}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(entry.createdAt, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function OpsRow({
  icon: Icon,
  label,
  value,
  href,
  highlight = false,
}: {
  icon: typeof Mail;
  label: string;
  value: number;
  href: string;
  highlight?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-accent"
      >
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-md [&_svg]:size-4",
            highlight
              ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
              : "bg-muted text-muted-foreground",
          )}
        >
          <Icon />
        </span>
        <span className="flex-1 font-medium text-foreground">{label}</span>
        <span
          className={cn(
            "tabular-nums font-semibold",
            highlight ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground",
          )}
        >
          {formatNumber(value)}
        </span>
      </Link>
    </li>
  );
}
