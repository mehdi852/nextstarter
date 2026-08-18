import type { Metadata } from "next";
import { CircleDollarSign, CreditCard, DollarSign, TrendingUp } from "lucide-react";

import { requireAdmin } from "@/lib/dal";
import { listAdminSubscriptions, summarizeSubscriptions } from "@/lib/admin";
import { isStripeConfigured } from "@/lib/stripe";
import { formatUSD } from "@/lib/plans";
import { formatNumber } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { SubscriptionsTable } from "@/components/admin/subscriptions-table";
import { SyncSubscriptionsButton } from "@/components/admin/sync-subscriptions-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Subscriptions" };

export default async function AdminSubscriptionsPage() {
  await requireAdmin();
  const subscriptions = await listAdminSubscriptions();
  const totals = summarizeSubscriptions(subscriptions);
  const stripeReady = isStripeConfigured();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Admin"
        title="Subscriptions"
        description="Revenue and billing state, derived from the local subscription table."
        actions={<SyncSubscriptionsButton />}
      />

      {!stripeReady ? (
        <Alert variant="info" icon={<CircleDollarSign />}>
          <AlertTitle>Stripe isn&apos;t configured</AlertTitle>
          <AlertDescription>
            Figures are computed from the local <code>Subscription</code> table
            (kept fresh by the webhook). Add <code>STRIPE_SECRET_KEY</code> to
            enable live resync from Stripe.
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="MRR"
          value={formatUSD(totals.mrrUsd)}
          icon={DollarSign}
          accent="success"
        />
        <StatCard label="ARR" value={formatUSD(totals.arrUsd)} icon={TrendingUp} />
        <StatCard
          label="Active (paying)"
          value={formatNumber(totals.activeCount)}
          icon={CreditCard}
          accent="brand"
        />
        <StatCard
          label="Total rows"
          value={formatNumber(totals.totalCount)}
          icon={CreditCard}
        />
      </section>

      <SubscriptionsTable subscriptions={subscriptions} />
    </div>
  );
}
