import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CreditCard,
  FileText,
  Mail,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  UserRound,
  Users,
} from "lucide-react";

import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { describeSubscription, getPersonalSubscription } from "@/lib/billing";
import { getPlan } from "@/lib/plans";
import { cn, formatNumber } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ upgrade?: string | string[] }>;
}) {
  const user = await requireUser();
  const { upgrade } = await searchParams;

  const [subscription, postCount, membershipCount, unreadCount] =
    await Promise.all([
      getPersonalSubscription(user.id),
      db.post.count({ where: { authorId: user.id } }),
      db.membership.count({ where: { userId: user.id } }),
      db.notification.count({ where: { userId: user.id, readAt: null } }),
    ]);

  const plan = describeSubscription(subscription);
  const upgradePlan = getPlan(
    typeof upgrade === "string" ? upgrade.toUpperCase() : undefined,
  );

  const firstName = user.name?.split(" ")[0];

  const stats: Array<{ label: string; value: string; icon: typeof FileText }> = [
    { label: "Current plan", value: plan.planName, icon: Sparkles },
    { label: "Posts", value: formatNumber(postCount), icon: FileText },
    { label: "Organizations", value: formatNumber(membershipCount), icon: Users },
    { label: "Unread alerts", value: formatNumber(unreadCount), icon: Bell },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Dashboard"
        title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        description="Here's a quick summary of your account."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/settings/profile">
              <UserRound /> Edit profile
            </Link>
          </Button>
        }
      />

      {!user.emailVerified ? (
        <Alert variant="warning" icon={<TriangleAlert />}>
          <AlertTitle>Verify your email address</AlertTitle>
          <AlertDescription>
            We sent a verification link to {user.email}.{" "}
            <Link
              href={`/verify-email?email=${encodeURIComponent(user.email)}`}
              className="font-medium underline underline-offset-2"
            >
              Resend or confirm it
            </Link>{" "}
            to unlock everything.
          </AlertDescription>
        </Alert>
      ) : null}

      {upgradePlan ? (
        <Alert variant="info" icon={<Sparkles />}>
          <AlertTitle>Your {upgradePlan.name} upgrade is almost ready</AlertTitle>
          <AlertDescription>
            Checkout goes live when billing is connected. You can review plans on
            the{" "}
            <Link
              href="/dashboard/billing"
              className="font-medium underline underline-offset-2"
            >
              Billing
            </Link>{" "}
            tab any time.
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="gap-0">
            <CardContent className="flex items-center gap-3 p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-5">
                <Icon />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
                <p className="truncate text-lg font-semibold text-foreground">
                  {value}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <PlanCard plan={plan} />
        <QuickActions />
      </div>
    </div>
  );
}

function PlanCard({
  plan,
}: {
  plan: ReturnType<typeof describeSubscription>;
}) {
  const catalog = getPlan(plan.planId);
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle>{plan.planName} plan</CardTitle>
          <Badge variant={plan.isPaidActive ? "success" : "secondary"}>
            {plan.isPaidActive ? "Active" : "Free"}
          </Badge>
          {plan.cancelAtPeriodEnd ? (
            <Badge variant="warning">Cancels at period end</Badge>
          ) : null}
        </div>
        <CardDescription>
          {catalog?.description ?? "Your current subscription."}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <ul className="grid gap-2 sm:grid-cols-2">
          {(catalog?.features ?? []).slice(0, 6).map((feature) => (
            <li
              key={feature}
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <ShieldCheck className="size-4 shrink-0 text-brand-500" />
              {feature}
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button asChild>
          <Link href="/dashboard/billing">
            <CreditCard /> Manage billing
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

function QuickActions() {
  const actions = [
    { label: "Profile", href: "/dashboard/settings/profile", icon: UserRound },
    { label: "Account & security", href: "/dashboard/settings/security", icon: ShieldCheck },
    { label: "Notifications", href: "/dashboard/settings/notifications", icon: Bell },
    { label: "Email preferences", href: "/dashboard/settings/account", icon: Mail },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick actions</CardTitle>
        <CardDescription>Jump straight to your settings.</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <ul className="space-y-1">
          {actions.map(({ label, href, icon: Icon }, i) => (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent",
                  i > 0 && "border-t-0",
                )}
              >
                <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-4">
                  <Icon />
                </span>
                <span className="flex-1">{label}</span>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
