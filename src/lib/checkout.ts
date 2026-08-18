import "server-only";

import { env } from "@/lib/env";
import {
  BILLING_UNCONFIGURED_MESSAGE,
  ensureOrgStripeCustomer,
  ensureUserStripeCustomer,
  getStripe,
  isStripeConfigured,
} from "@/lib/stripe";
import {
  getPlan,
  stripePriceId,
  type BillingCycle,
  type PlanId,
} from "@/lib/plans";

/**
 * Stripe Checkout + Customer Portal engine (Phase 10, server-only).
 *
 * These helpers own the actual Stripe network calls; the Server Actions
 * (`startCheckoutAction`, `openBillingPortalAction`, and the org equivalents)
 * are thin wrappers that authorize, call one of these, and redirect. Every
 * function returns a discriminated result and NEVER throws for the "not
 * configured / no price / provider error" cases, so callers can degrade
 * gracefully instead of 500-ing.
 */

export type CheckoutFailureReason =
  | "unconfigured"
  | "invalid_plan"
  | "no_customer"
  | "error";

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; reason: CheckoutFailureReason; message: string };

/** Absolute URL from an app-relative path (Stripe requires absolute URLs). */
function appUrl(path: string): string {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return `${base}${path}`;
}

interface CheckoutInput {
  planId: PlanId;
  cycle: BillingCycle;
  /** App-relative path; may contain the `{CHECKOUT_SESSION_ID}` template. */
  successPath: string;
  cancelPath: string;
}

/** Start a subscription Checkout Session scoped to a personal (user) account. */
export async function createUserCheckout(
  user: {
    id: string;
    email: string;
    name: string | null;
    stripeCustomerId: string | null;
  },
  input: CheckoutInput,
): Promise<CheckoutResult> {
  const price = resolvePrice(input);
  if (!price.ok) return price;

  try {
    const customerId = await ensureUserStripeCustomer(user);
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: price.priceId, quantity: 1 }],
      success_url: appUrl(input.successPath),
      cancel_url: appUrl(input.cancelPath),
      client_reference_id: user.id,
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      // Stamp ownership on the resulting subscription so the webhook can attach
      // it to the right owner even out of order.
      subscription_data: {
        metadata: { userId: user.id, scope: "user", plan: input.planId },
      },
      metadata: { userId: user.id, scope: "user", plan: input.planId },
    });
    return finalize(session.url);
  } catch (error) {
    return providerError(error, "user checkout");
  }
}

/** Start a subscription Checkout Session scoped to an organization (team). */
export async function createOrgCheckout(
  org: { id: string; name: string; stripeCustomerId: string | null },
  input: CheckoutInput & { actingUserEmail?: string | null },
): Promise<CheckoutResult> {
  const price = resolvePrice(input);
  if (!price.ok) return price;

  try {
    const customerId = await ensureOrgStripeCustomer(org, input.actingUserEmail);
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: price.priceId, quantity: 1 }],
      success_url: appUrl(input.successPath),
      cancel_url: appUrl(input.cancelPath),
      client_reference_id: org.id,
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      subscription_data: {
        metadata: {
          organizationId: org.id,
          scope: "org",
          plan: input.planId,
        },
      },
      metadata: {
        organizationId: org.id,
        scope: "org",
        plan: input.planId,
      },
    });
    return finalize(session.url);
  } catch (error) {
    return providerError(error, "org checkout");
  }
}

/** Create a Customer Portal session for an existing Stripe customer. */
export async function createBillingPortalSession(
  customerId: string,
  returnPath: string,
): Promise<CheckoutResult> {
  if (!isStripeConfigured()) {
    return {
      ok: false,
      reason: "unconfigured",
      message: BILLING_UNCONFIGURED_MESSAGE,
    };
  }
  try {
    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: appUrl(returnPath),
    });
    return { ok: true, url: session.url };
  } catch (error) {
    return providerError(error, "billing portal");
  }
}

// --- internal ---------------------------------------------------------------

function resolvePrice(
  input: Pick<CheckoutInput, "planId" | "cycle">,
):
  | { ok: true; priceId: string }
  | { ok: false; reason: CheckoutFailureReason; message: string } {
  if (!isStripeConfigured()) {
    return {
      ok: false,
      reason: "unconfigured",
      message: BILLING_UNCONFIGURED_MESSAGE,
    };
  }
  const plan = getPlan(input.planId);
  if (!plan || !plan.checkout) {
    return {
      ok: false,
      reason: "invalid_plan",
      message: "That plan can't be purchased.",
    };
  }
  const priceId = stripePriceId(plan, input.cycle);
  if (!priceId) {
    return {
      ok: false,
      reason: "unconfigured",
      message: `No Stripe price is configured for ${plan.name} (${input.cycle}).`,
    };
  }
  return { ok: true, priceId };
}

function finalize(url: string | null): CheckoutResult {
  if (!url) {
    return {
      ok: false,
      reason: "error",
      message: "Stripe did not return a checkout URL. Please try again.",
    };
  }
  return { ok: true, url };
}

function providerError(error: unknown, context: string): CheckoutResult {
  console.error(`[billing] Stripe ${context} failed:`, error);
  return {
    ok: false,
    reason: "error",
    message: "Something went wrong reaching Stripe. Please try again.",
  };
}
