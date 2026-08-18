import "server-only";

import Stripe from "stripe";

import { env } from "@/lib/env";
import { db } from "@/lib/db";
import {
  BillingInterval,
  SubscriptionStatus,
} from "@/generated/prisma/client";

/**
 * Server-only Stripe client + customer/mapping helpers (Phase 10).
 *
 * The API version is PINNED (never "latest") so upgrading the `stripe` package
 * can't silently change webhook payload shapes underneath us. When Stripe keys
 * are blank the app must still boot and every billing surface must degrade
 * gracefully — so we NEVER construct the client at import time: `getStripe()` is
 * lazy and throws a typed error, and callers first check `isStripeConfigured()`.
 */

/**
 * Pinned Stripe API version. Matches the `stripe@22` bundled version so the
 * request/response types line up with the SDK. Bump deliberately (and re-test
 * the webhook) when upgrading.
 */
export const STRIPE_API_VERSION = "2026-06-24.dahlia" as const;

/** Shown wherever billing is invoked but Stripe env vars are not yet set. */
export const BILLING_UNCONFIGURED_MESSAGE =
  "Billing isn't configured yet. Add your Stripe keys to enable checkout.";

/** Thrown by {@link getStripe} when `STRIPE_SECRET_KEY` is empty. */
export class StripeNotConfiguredError extends Error {
  constructor() {
    super("Stripe is not configured (STRIPE_SECRET_KEY is empty).");
    this.name = "StripeNotConfiguredError";
  }
}

/** True once the secret key is present. Guard every Stripe call with this. */
export function isStripeConfigured(): boolean {
  return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_SECRET_KEY.length > 0);
}

let client: Stripe | null = null;

/**
 * The lazily-constructed Stripe client. Throws {@link StripeNotConfiguredError}
 * when unconfigured — callers should short-circuit on `isStripeConfigured()`
 * first and surface {@link BILLING_UNCONFIGURED_MESSAGE} instead of crashing.
 */
export function getStripe(): Stripe {
  if (!isStripeConfigured()) throw new StripeNotConfiguredError();
  if (!client) {
    client = new Stripe(env.STRIPE_SECRET_KEY as string, {
      apiVersion: STRIPE_API_VERSION,
      appInfo: { name: "NextStarter", version: "0.1.0" },
      typescript: true,
    });
  }
  return client;
}

// ---------------------------------------------------------------------------
// Ensure-customer helpers (one Stripe customer per user AND per organization)
// ---------------------------------------------------------------------------

/**
 * Return the user's Stripe customer id, creating (and persisting) one on first
 * use. The customer is tagged with `{ userId, scope: "user" }` metadata so the
 * webhook can resolve ownership even if a subscription arrives without it.
 */
export async function ensureUserStripeCustomer(user: {
  id: string;
  email: string;
  name: string | null;
  stripeCustomerId: string | null;
}): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const stripe = getStripe();
  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name ?? undefined,
    metadata: { userId: user.id, scope: "user" },
  });

  // Persist. `updateMany` guards against a concurrent request that already set
  // a customer id (only writes when still null) so we don't clobber it.
  const updated = await db.user.updateMany({
    where: { id: user.id, stripeCustomerId: null },
    data: { stripeCustomerId: customer.id },
  });
  if (updated.count === 0) {
    const fresh = await db.user.findUnique({
      where: { id: user.id },
      select: { stripeCustomerId: true },
    });
    if (fresh?.stripeCustomerId) return fresh.stripeCustomerId;
  }
  return customer.id;
}

/**
 * Return the organization's Stripe customer id, creating + persisting one on
 * first use. Tagged with `{ organizationId, scope: "org" }`. `email` seeds the
 * receipt address (typically the acting owner's email).
 */
export async function ensureOrgStripeCustomer(
  org: { id: string; name: string; stripeCustomerId: string | null },
  email?: string | null,
): Promise<string> {
  if (org.stripeCustomerId) return org.stripeCustomerId;

  const stripe = getStripe();
  const customer = await stripe.customers.create({
    name: org.name,
    email: email ?? undefined,
    metadata: { organizationId: org.id, scope: "org" },
  });

  const updated = await db.organization.updateMany({
    where: { id: org.id, stripeCustomerId: null },
    data: { stripeCustomerId: customer.id },
  });
  if (updated.count === 0) {
    const fresh = await db.organization.findUnique({
      where: { id: org.id },
      select: { stripeCustomerId: true },
    });
    if (fresh?.stripeCustomerId) return fresh.stripeCustomerId;
  }
  return customer.id;
}

// ---------------------------------------------------------------------------
// Stripe -> local model mapping
// ---------------------------------------------------------------------------

/** Map a Stripe subscription status onto the Prisma `SubscriptionStatus` enum. */
export function mapStripeStatus(
  status: Stripe.Subscription.Status,
): SubscriptionStatus {
  switch (status) {
    case "trialing":
      return SubscriptionStatus.TRIALING;
    case "active":
      return SubscriptionStatus.ACTIVE;
    case "past_due":
      return SubscriptionStatus.PAST_DUE;
    case "canceled":
      return SubscriptionStatus.CANCELED;
    case "unpaid":
      return SubscriptionStatus.UNPAID;
    case "incomplete":
      return SubscriptionStatus.INCOMPLETE;
    case "incomplete_expired":
      return SubscriptionStatus.INCOMPLETE_EXPIRED;
    case "paused":
      return SubscriptionStatus.PAUSED;
    default:
      return SubscriptionStatus.INCOMPLETE;
  }
}

/** Map a Stripe recurring interval onto the Prisma `BillingInterval` enum. */
export function mapStripeInterval(
  interval: Stripe.Price.Recurring.Interval | null | undefined,
): BillingInterval | null {
  if (interval === "year") return BillingInterval.YEAR;
  if (interval === "month") return BillingInterval.MONTH;
  return null;
}

/** Unix seconds -> Date (or null). */
export function toDate(seconds: number | null | undefined): Date | null {
  return typeof seconds === "number" ? new Date(seconds * 1000) : null;
}

/**
 * Current billing period for a subscription. In recent Stripe API versions the
 * period lives on the subscription *item*, not the subscription object, so we
 * read it from the first item.
 */
export function subscriptionPeriod(sub: Stripe.Subscription): {
  start: Date | null;
  end: Date | null;
} {
  const item = sub.items.data[0];
  return {
    start: toDate(item?.current_period_start),
    end: toDate(item?.current_period_end),
  };
}
