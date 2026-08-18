import type { Metadata } from "next";
import { CircleCheckBig, Download } from "lucide-react";

import { requireUser } from "@/lib/dal";
import {
  describeSubscription,
  formatMoney,
  getPersonalSubscription,
  listInvoices,
  subscriptionStatusLabel,
} from "@/lib/billing";
import { isStripeConfigured } from "@/lib/stripe";
import { PLANS, formatUSD, priceFor } from "@/lib/plans";
import { formatDate } from "@/lib/utils";
import { startCheckoutAction } from "@/app/(marketing)/pricing/actions";
import { BillingManageButton } from "@/components/dashboard/billing-manage-button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Billing" };

/** Map a `?checkout=` return status to a user-facing alert. */
function checkoutNotice(status: string | undefined): {
  variant: "success" | "warning" | "info";
  title: string;
  description: string;
} | null {
  switch (status) {
    case "canceled":
      return {
        variant: "info",
        title: "Checkout canceled",
        description: "No changes were made. You can pick a plan whenever you're ready.",
      };
    case "unconfigured":
      return {
        variant: "warning",
        title: "Billing isn't configured yet",
        description:
          "Stripe keys haven't been added, so checkout is unavailable. Everything else works as usual.",
      };
    case "invalid_plan":
      return {
        variant: "warning",
        title: "That plan can't be purchased",
        description: "Pick one of the paid plans below to upgrade.",
      };
    case "error":
      return {
        variant: "warning",
        title: "Something went wrong",
        description: "We couldn't reach Stripe. Please try again in a moment.",
      };
    default:
      return null;
  }
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const user = await requireUser();
  const { checkout } = await searchParams;

  const [subscription, invoices] = await Promise.all([
    getPersonalSubscription(user.id),
    listInvoices(user.stripeCustomerId),
  ]);
  const plan = describeSubscription(subscription);
  const notice = checkoutNotice(checkout);
  const stripeReady = isStripeConfigured();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Billing"
        title="Billing & plans"
        description="Manage your subscription and payment details."
      />

      {notice ? (
        <Alert variant={notice.variant}>
          <AlertTitle>{notice.title}</AlertTitle>
          <AlertDescription>{notice.description}</AlertDescription>
        </Alert>
      ) : null}

      {!stripeReady && !notice ? (
        <Alert variant="info">
          <AlertTitle>Billing runs on Stripe</AlertTitle>
          <AlertDescription>
            Checkout activates as soon as Stripe keys are added. Until then plans
            display here but can&apos;t be purchased.
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Current subscription */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>{plan.planName} plan</CardTitle>
            <Badge variant={plan.isPaidActive ? "success" : "secondary"}>
              {subscriptionStatusLabel(plan.status)}
            </Badge>
            {plan.cancelAtPeriodEnd ? (
              <Badge variant="warning">Cancels at period end</Badge>
            ) : null}
          </div>
          <CardDescription>
            {plan.isPaidActive && plan.currentPeriodEnd
              ? `${plan.cancelAtPeriodEnd ? "Access ends" : "Renews"} on ${formatDate(plan.currentPeriodEnd)}.`
              : "You're on the Free plan. Upgrade any time for more."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 pt-0">
          <BillingManageButton />
        </CardContent>
      </Card>

      {/* Plan catalog */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
          Plans
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {PLANS.map((catalogPlan) => {
            const isCurrent = catalogPlan.id === plan.planId;
            const price = priceFor(catalogPlan, "monthly");
            return (
              <Card
                key={catalogPlan.id}
                className={isCurrent ? "border-brand-400 ring-1 ring-brand-400/40" : undefined}
              >
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base">{catalogPlan.name}</CardTitle>
                    {isCurrent ? <Badge variant="brand">Current</Badge> : null}
                    {catalogPlan.badge && !isCurrent ? (
                      <Badge variant="secondary">{catalogPlan.badge}</Badge>
                    ) : null}
                  </div>
                  <CardDescription>{catalogPlan.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4 pt-0">
                  <p className="flex items-baseline gap-1">
                    <span className="font-display text-2xl font-semibold text-foreground">
                      {formatUSD(price)}
                    </span>
                    <span className="text-sm text-muted-foreground">/mo</span>
                  </p>
                  <ul className="flex-1 space-y-2">
                    {catalogPlan.features.slice(0, 4).map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-sm text-muted-foreground"
                      >
                        <CircleCheckBig className="mt-0.5 size-4 shrink-0 text-brand-500" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {isCurrent ? (
                    <Button variant="outline" disabled className="w-full">
                      Current plan
                    </Button>
                  ) : catalogPlan.checkout ? (
                    <form action={startCheckoutAction} className="w-full">
                      <input type="hidden" name="plan" value={catalogPlan.id} />
                      <input type="hidden" name="interval" value="monthly" />
                      <Button
                        type="submit"
                        variant={catalogPlan.highlighted ? "default" : "outline"}
                        className="w-full"
                      >
                        {plan.isPaidActive ? "Switch plan" : catalogPlan.cta}
                      </Button>
                    </form>
                  ) : (
                    <Button variant="outline" disabled className="w-full">
                      Free forever
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Invoices */}
      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>Your payment history.</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {stripeReady
                ? "No invoices yet. They'll appear here after your first payment."
                : "Invoices will appear here once billing is connected."}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {invoices.map((invoice) => (
                <li
                  key={invoice.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {invoice.number ?? invoice.id}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(invoice.created)}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {formatMoney(invoice.amountPaid || invoice.amountDue, invoice.currency)}
                  </span>
                  {invoice.status ? (
                    <Badge
                      variant={invoice.status === "paid" ? "success" : "secondary"}
                    >
                      {invoice.status}
                    </Badge>
                  ) : null}
                  {invoice.hostedInvoiceUrl ? (
                    <Button asChild variant="ghost" size="sm">
                      <a
                        href={invoice.hostedInvoiceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download /> View
                      </a>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
