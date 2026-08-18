"use server";

import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/dal";
import { getPlan, type BillingCycle, type PlanId } from "@/lib/plans";
import { createUserCheckout } from "@/lib/checkout";

/**
 * Pricing CTA handler — starts a **personal** Stripe Checkout Session.
 *
 * Routing:
 *  - Free (or unknown) plan          -> sign-up
 *  - Paid plan, signed-out visitor   -> sign-up, preserving the plan+cycle
 *                                       intent as a post-auth callback
 *  - Paid plan, authenticated user   -> Stripe Checkout (redirect to session.url)
 *
 * Auth is re-checked against the DB via the DAL (`getCurrentUser`), not the raw
 * token. When Stripe is unconfigured or has no matching price, we DON'T crash —
 * we redirect to the Billing tab with a `?checkout=<reason>` notice so the flow
 * degrades gracefully until keys are added.
 *
 * Org-scoped checkout lives in the org Billing surface
 * (`app/dashboard/organizations/[slug]/billing/actions.ts`).
 */
export async function startCheckoutAction(formData: FormData): Promise<void> {
  const planRaw = formData.get("plan");
  const cycleRaw = formData.get("interval");
  const cycle: BillingCycle = cycleRaw === "annual" ? "annual" : "monthly";
  const plan = getPlan(typeof planRaw === "string" ? planRaw : null);

  if (!plan || !plan.checkout) {
    redirect("/sign-up");
  }

  const user = await getCurrentUser();
  if (!user) {
    const next = `/pricing?plan=${plan.id}&interval=${cycle}`;
    redirect(`/sign-up?callbackUrl=${encodeURIComponent(next)}`);
  }

  const result = await createUserCheckout(user, {
    planId: plan.id as PlanId,
    cycle,
    successPath: "/dashboard/billing/return?session_id={CHECKOUT_SESSION_ID}",
    cancelPath: "/dashboard/billing?checkout=canceled",
  });

  if (result.ok) redirect(result.url);

  // Graceful degrade (unconfigured / no price / provider error).
  redirect(`/dashboard/billing?checkout=${result.reason}`);
}
