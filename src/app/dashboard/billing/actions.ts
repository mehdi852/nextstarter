"use server";

import { redirect } from "next/navigation";

import { requireUser } from "@/lib/dal";
import { BILLING_UNCONFIGURED_MESSAGE, isStripeConfigured } from "@/lib/stripe";
import { createBillingPortalSession } from "@/lib/checkout";

/**
 * Open the Stripe Customer Portal for the current user (manage payment method,
 * download invoices, cancel/renew). On success this redirects to Stripe (the
 * function never returns in that case). When billing isn't set up yet — Stripe
 * unconfigured, or the user has no customer id (never checked out) — it returns
 * a friendly message the client surfaces via a toast.
 */
export async function openBillingPortalAction(): Promise<{
  ok: false;
  message: string;
}> {
  const user = await requireUser();

  if (!isStripeConfigured()) {
    return { ok: false, message: BILLING_UNCONFIGURED_MESSAGE };
  }
  if (!user.stripeCustomerId) {
    return {
      ok: false,
      message: "No billing account yet — start a plan to manage billing.",
    };
  }

  const result = await createBillingPortalSession(
    user.stripeCustomerId,
    "/dashboard/billing",
  );
  if (result.ok) redirect(result.url);
  return { ok: false, message: result.message };
}
