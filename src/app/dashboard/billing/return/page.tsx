import type { Metadata } from "next";
import Link from "next/link";
import type Stripe from "stripe";
import { CircleCheckBig, Clock } from "lucide-react";

import { requireUser } from "@/lib/dal";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { upsertSubscriptionFromStripe } from "@/lib/stripe-webhook";
import { getPlan } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Payment complete" };

/**
 * Stripe Checkout return page (the `success_url` target). Webhooks are the
 * source of truth for subscription state, but delivery can lag — especially in
 * local dev without the Stripe CLI forwarding. So when we can prove the session
 * belongs to the current user, we reconcile it immediately here as a fallback,
 * then show a confirmation. Never blocks or errors the render on Stripe hiccups.
 */
export default async function BillingReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const user = await requireUser();
  const { session_id: sessionId } = await searchParams;

  let planName: string | null = null;
  let provisioning = false;

  if (sessionId && isStripeConfigured()) {
    try {
      const stripe = getStripe();
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["subscription"],
      });

      // Only act on a session that belongs to this signed-in user.
      const ownsSession = session.metadata?.userId === user.id;
      const subscription = session.subscription;

      if (ownsSession && subscription && typeof subscription !== "string") {
        // Reconcile now (idempotent) so the Billing tab is correct even if the
        // webhook hasn't landed yet.
        await upsertSubscriptionFromStripe(subscription as Stripe.Subscription);
        const planId = subscription.metadata?.plan;
        planName = getPlan(planId)?.name ?? null;
      } else if (ownsSession) {
        provisioning = true;
      }
    } catch (error) {
      console.error("[billing-return] failed to reconcile session:", error);
      provisioning = true;
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-16 sm:px-6">
      <Card className="w-full text-center">
        <CardHeader className="items-center gap-3">
          <span
            className={
              provisioning
                ? "flex size-12 items-center justify-center rounded-full bg-info/10 text-info [&_svg]:size-6"
                : "flex size-12 items-center justify-center rounded-full bg-success/10 text-success [&_svg]:size-6"
            }
          >
            {provisioning ? <Clock /> : <CircleCheckBig />}
          </span>
          <CardTitle>
            {provisioning
              ? "Finishing up your subscription"
              : planName
                ? `You're on ${planName}`
                : "Payment complete"}
          </CardTitle>
          <CardDescription>
            {provisioning
              ? "Your payment went through. We're activating your plan — this usually takes just a few seconds."
              : "Thanks for subscribing! Your plan is active and your receipt is on its way by email."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3 pt-0">
          <Button asChild className="w-full sm:w-auto">
            <Link href="/dashboard/billing">Go to billing</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full sm:w-auto">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
