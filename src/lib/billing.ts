import "server-only";

import { forbidden } from "next/navigation";

import { db } from "@/lib/db";
import {
  getPlan,
  planAtLeast,
  planHasFeature,
  type PlanFeature,
  type PlanId,
} from "@/lib/plans";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import type { Subscription } from "@/generated/prisma/client";
import type Stripe from "stripe";

/**
 * Billing data-access + plan-gating layer (Phase 8 reads, Phase 10 Stripe).
 *
 * The account/org Billing tabs read local `Subscription` rows through the
 * `get*Subscription` / `describeSubscription` helpers here; the actual Stripe
 * network work (checkout, portal, webhook reconciliation) lives in
 * `src/lib/stripe.ts` / `checkout.ts` / `stripe-webhook.ts`. The plan-gating
 * helpers (`requireUserPlan` / `userCanUseFeature` / org variants) are the
 * reusable feature-access gates later phases enforce in Server Actions + the
 * DAL. Everything degrades gracefully when Stripe is unconfigured.
 */

/** Statuses that grant a user paid access right now. */
const ACTIVE_STATUSES = new Set(["ACTIVE", "TRIALING", "PAST_DUE"]);

/**
 * The signed-in user's personal (non-org) subscription, if any. Prefers an
 * active/trialing row, else the most recently updated one.
 */
export async function getPersonalSubscription(
  userId: string,
): Promise<Subscription | null> {
  const subscriptions = await db.subscription.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });
  if (subscriptions.length === 0) return null;
  return (
    subscriptions.find((s) => ACTIVE_STATUSES.has(s.status)) ?? subscriptions[0]!
  );
}

/**
 * An organization's subscription, if any. Prefers an active/trialing row, else
 * the most recently updated one. Mirrors {@link getPersonalSubscription} for the
 * org billing surface (Phase 9/10).
 */
export async function getOrganizationSubscription(
  organizationId: string,
): Promise<Subscription | null> {
  const subscriptions = await db.subscription.findMany({
    where: { organizationId },
    orderBy: { updatedAt: "desc" },
  });
  if (subscriptions.length === 0) return null;
  return (
    subscriptions.find((s) => ACTIVE_STATUSES.has(s.status)) ?? subscriptions[0]!
  );
}

export interface SubscriptionSummary {
  planId: PlanId;
  planName: string;
  status: string;
  /** True when the plan is a paid tier currently granting access. */
  isPaidActive: boolean;
  interval: "MONTH" | "YEAR" | null;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: Date | null;
  trialEndsAt: Date | null;
  /** True when there is no subscription row at all (implicit Free). */
  isImplicitFree: boolean;
}

/** Normalize a `Subscription` row (or its absence) into display-ready fields. */
export function describeSubscription(
  subscription: Subscription | null,
): SubscriptionSummary {
  if (!subscription) {
    const free = getPlan("FREE");
    return {
      planId: "FREE",
      planName: free?.name ?? "Free",
      status: "ACTIVE",
      isPaidActive: false,
      interval: null,
      cancelAtPeriodEnd: false,
      currentPeriodEnd: null,
      trialEndsAt: null,
      isImplicitFree: true,
    };
  }

  const plan = getPlan(subscription.plan);
  return {
    planId: subscription.plan,
    planName: plan?.name ?? subscription.plan,
    status: subscription.status,
    isPaidActive:
      subscription.plan !== "FREE" && ACTIVE_STATUSES.has(subscription.status),
    interval: subscription.interval,
    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    currentPeriodEnd: subscription.currentPeriodEnd,
    trialEndsAt: subscription.trialEndsAt,
    isImplicitFree: false,
  };
}

/** Human-friendly label for a Prisma `SubscriptionStatus`. */
export function subscriptionStatusLabel(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "Active";
    case "TRIALING":
      return "Trialing";
    case "PAST_DUE":
      return "Past due";
    case "CANCELED":
      return "Canceled";
    case "UNPAID":
      return "Unpaid";
    case "INCOMPLETE":
      return "Incomplete";
    case "INCOMPLETE_EXPIRED":
      return "Expired";
    case "PAUSED":
      return "Paused";
    default:
      return status;
  }
}

// ---------------------------------------------------------------------------
// Plan gating (feature access + limits) — reusable server-side gates
// ---------------------------------------------------------------------------
//
// These resolve the *effective* plan (an active paid subscription, else FREE)
// and gate features/limits. Later phases call them in Server Actions and the
// DAL to enforce entitlements (e.g. `requireUserFeature(user.id, "apiAccess")`).
// Pure plan → capability mapping lives in `src/lib/plans.ts`
// (`planHasFeature` / `planLimit` / `planAtLeast`).

/** The user's effective plan id — an active paid tier, otherwise FREE. */
export async function getUserPlanId(userId: string): Promise<PlanId> {
  const summary = describeSubscription(await getPersonalSubscription(userId));
  return summary.isPaidActive ? summary.planId : "FREE";
}

/** The organization's effective plan id — an active paid tier, otherwise FREE. */
export async function getOrganizationPlanId(
  organizationId: string,
): Promise<PlanId> {
  const summary = describeSubscription(
    await getOrganizationSubscription(organizationId),
  );
  return summary.isPaidActive ? summary.planId : "FREE";
}

/** Does the user's effective plan grant `feature`? */
export async function userCanUseFeature(
  userId: string,
  feature: PlanFeature,
): Promise<boolean> {
  return planHasFeature(await getUserPlanId(userId), feature);
}

/** Does the org's effective plan grant `feature`? */
export async function orgCanUseFeature(
  organizationId: string,
  feature: PlanFeature,
): Promise<boolean> {
  return planHasFeature(await getOrganizationPlanId(organizationId), feature);
}

/** 403 (`forbidden()`) unless the user's plan grants `feature`. */
export async function requireUserFeature(
  userId: string,
  feature: PlanFeature,
): Promise<void> {
  if (!(await userCanUseFeature(userId, feature))) forbidden();
}

/** 403 unless the user's plan is at least `minimum`. */
export async function requireUserPlan(
  userId: string,
  minimum: PlanId,
): Promise<void> {
  if (!planAtLeast(await getUserPlanId(userId), minimum)) forbidden();
}

/** 403 unless the org's plan grants `feature`. */
export async function requireOrgFeature(
  organizationId: string,
  feature: PlanFeature,
): Promise<void> {
  if (!(await orgCanUseFeature(organizationId, feature))) forbidden();
}

/** 403 unless the org's plan is at least `minimum`. */
export async function requireOrgPlan(
  organizationId: string,
  minimum: PlanId,
): Promise<void> {
  if (!planAtLeast(await getOrganizationPlanId(organizationId), minimum)) {
    forbidden();
  }
}

// ---------------------------------------------------------------------------
// Invoices (read from Stripe when configured)
// ---------------------------------------------------------------------------

export interface InvoiceSummary {
  id: string;
  number: string | null;
  status: string | null;
  /** Amount due in the smallest currency unit (e.g. cents). */
  amountDue: number;
  amountPaid: number;
  currency: string;
  created: Date;
  hostedInvoiceUrl: string | null;
  invoicePdf: string | null;
}

/**
 * Recent invoices for a Stripe customer, newest first. Returns `[]` when Stripe
 * is unconfigured, the customer is null, or the API errors — the Billing UI
 * shows an empty/"connect billing" state rather than failing.
 */
export async function listInvoices(
  stripeCustomerId: string | null,
  limit = 12,
): Promise<InvoiceSummary[]> {
  if (!stripeCustomerId || !isStripeConfigured()) return [];
  try {
    const stripe = getStripe();
    const invoices = await stripe.invoices.list({
      customer: stripeCustomerId,
      limit,
    });
    return invoices.data.map((invoice: Stripe.Invoice) => ({
      id: invoice.id ?? "",
      number: invoice.number,
      status: invoice.status,
      amountDue: invoice.amount_due,
      amountPaid: invoice.amount_paid,
      currency: invoice.currency,
      created: new Date(invoice.created * 1000),
      hostedInvoiceUrl: invoice.hosted_invoice_url ?? null,
      invoicePdf: invoice.invoice_pdf ?? null,
    }));
  } catch (error) {
    console.error("[billing] failed to list invoices:", error);
    return [];
  }
}

/** Format an amount in a currency's minor units (e.g. 1900 USD -> "$19.00"). */
export function formatMoney(minorUnits: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(minorUnits / 100);
}

// ---------------------------------------------------------------------------
// Provider teardown (real Stripe cancel) — called before account/org deletion
// ---------------------------------------------------------------------------

/** Collect the Stripe subscription ids attached to a `where` filter. */
async function stripeSubscriptionIds(
  where: { userId: string } | { organizationId: string },
): Promise<string[]> {
  const rows = await db.subscription.findMany({
    where: { ...where, stripeSubscriptionId: { not: null } },
    select: { stripeSubscriptionId: true },
  });
  return rows
    .map((s) => s.stripeSubscriptionId)
    .filter((id): id is string => Boolean(id));
}

/**
 * Cancel every Stripe subscription attached to a user before their account is
 * deleted. Best-effort: local rows are removed by the account-deletion cascade
 * regardless, and a provider error must never block the deletion. No-op (logged)
 * when Stripe is unconfigured.
 *
 * @returns the Stripe subscription ids that were targeted for cancellation.
 */
export async function cancelSubscriptionsForUser(
  userId: string,
): Promise<string[]> {
  const ids = await stripeSubscriptionIds({ userId });
  await cancelStripeSubscriptions(ids, `user ${userId}`);
  return ids;
}

/**
 * Tear down billing for an organization before it is deleted (Phase 9 org
 * "delete organization" danger-zone action). Same best-effort semantics as
 * {@link cancelSubscriptionsForUser}.
 *
 * @returns the Stripe subscription ids that were targeted for cancellation.
 */
export async function cancelSubscriptionsForOrganization(
  organizationId: string,
): Promise<string[]> {
  const ids = await stripeSubscriptionIds({ organizationId });
  await cancelStripeSubscriptions(ids, `org ${organizationId}`);
  return ids;
}

/** Best-effort cancel a set of Stripe subscriptions; never throws. */
async function cancelStripeSubscriptions(
  ids: string[],
  context: string,
): Promise<void> {
  if (ids.length === 0) return;
  if (!isStripeConfigured()) {
    console.info(
      `[billing] Stripe unconfigured; skipping provider cancel for ${context}: ${ids.join(", ")}`,
    );
    return;
  }
  const stripe = getStripe();
  const results = await Promise.allSettled(
    ids.map((id) => stripe.subscriptions.cancel(id)),
  );
  for (const [i, result] of results.entries()) {
    if (result.status === "rejected") {
      console.error(
        `[billing] failed to cancel Stripe subscription ${ids[i]} for ${context}:`,
        result.reason,
      );
    }
  }
}
