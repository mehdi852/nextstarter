import "server-only";

import type Stripe from "stripe";

import { db } from "@/lib/db";
import { formatMoney } from "@/lib/billing";
import {
  createNotification,
  notifyOrganizationManagers,
} from "@/lib/notifications";
import {
  sendPaymentFailedEmail,
  sendSubscriptionReceiptEmail,
} from "@/lib/mail";
import { getPlan, planForPriceId } from "@/lib/plans";
import { siteConfig } from "@/lib/site";
import {
  getStripe,
  mapStripeInterval,
  mapStripeStatus,
  subscriptionPeriod,
  toDate,
} from "@/lib/stripe";
import { SubscriptionPlan } from "@/generated/prisma/client";

/**
 * Stripe webhook business logic (Phase 10, server-only).
 *
 * The route handler owns transport concerns (raw body, signature verification,
 * `WebhookEvent` idempotency). This module owns the DOMAIN effect: reconciling
 * Stripe's subscription state into our local `Subscription` table. Kept separate
 * so the billing-return page can reuse `upsertSubscriptionFromStripe` to
 * reconcile immediately in local dev when webhook delivery lags.
 */

/** Owner side of the `Subscription` user-XOR-org invariant. */
type SubscriptionOwner = { userId: string } | { organizationId: string };

/**
 * Resolve which local owner a Stripe subscription belongs to, in priority order:
 *  1. subscription metadata (stamped at checkout),
 *  2. customer metadata (stamped at ensure-customer),
 *  3. local lookup by `stripeCustomerId`.
 * Returns `null` when unresolvable (logged by the caller).
 */
async function resolveOwner(
  sub: Stripe.Subscription,
  customerId: string,
): Promise<SubscriptionOwner | null> {
  const subMeta = sub.metadata ?? {};
  if (subMeta.organizationId) return { organizationId: subMeta.organizationId };
  if (subMeta.userId) return { userId: subMeta.userId };

  // Customer metadata.
  try {
    const customer = await getStripe().customers.retrieve(customerId);
    if (!customer.deleted) {
      const meta = customer.metadata ?? {};
      if (meta.organizationId) return { organizationId: meta.organizationId };
      if (meta.userId) return { userId: meta.userId };
    }
  } catch (error) {
    console.error("[stripe-webhook] customer retrieve failed:", error);
  }

  // Local lookup by stored customer id.
  const org = await db.organization.findFirst({
    where: { stripeCustomerId: customerId },
    select: { id: true },
  });
  if (org) return { organizationId: org.id };

  const user = await db.user.findFirst({
    where: { stripeCustomerId: customerId },
    select: { id: true },
  });
  if (user) return { userId: user.id };

  return null;
}

/**
 * Idempotently reconcile a Stripe subscription into the local `Subscription`
 * table. Matches an existing row by `stripeSubscriptionId` (update in place),
 * otherwise creates one attached to the resolved owner (user XOR org).
 */
export async function upsertSubscriptionFromStripe(
  sub: Stripe.Subscription,
): Promise<void> {
  const customerId =
    typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  const item = sub.items.data[0];
  const priceId = item?.price?.id ?? null;
  const mapped = planForPriceId(priceId);
  const { start, end } = subscriptionPeriod(sub);

  const data = {
    stripeCustomerId: customerId,
    stripePriceId: priceId,
    plan: (mapped?.plan ?? "FREE") as SubscriptionPlan,
    status: mapStripeStatus(sub.status),
    interval: mapStripeInterval(item?.price?.recurring?.interval),
    quantity: item?.quantity ?? 1,
    currentPeriodStart: start,
    currentPeriodEnd: end,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
    canceledAt: toDate(sub.canceled_at),
    trialEndsAt: toDate(sub.trial_end),
  };

  const existing = await db.subscription.findUnique({
    where: { stripeSubscriptionId: sub.id },
    select: { id: true },
  });

  if (existing) {
    await db.subscription.update({
      where: { stripeSubscriptionId: sub.id },
      data,
    });
    return;
  }

  const owner = await resolveOwner(sub, customerId);
  if (!owner) {
    console.error(
      `[stripe-webhook] could not resolve owner for subscription ${sub.id} (customer ${customerId}); skipping.`,
    );
    return;
  }

  await db.subscription.create({
    data: { stripeSubscriptionId: sub.id, ...owner, ...data },
  });
}

/** Extract the subscription id an invoice was generated for (or null). */
function invoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const sub = invoice.parent?.subscription_details?.subscription;
  if (!sub) return null;
  return typeof sub === "string" ? sub : sub.id;
}

/** Retrieve the subscription an invoice references (or null if none). */
async function retrieveInvoiceSubscription(
  invoice: Stripe.Invoice,
): Promise<Stripe.Subscription | null> {
  const subscriptionId = invoiceSubscriptionId(invoice);
  if (!subscriptionId) return null;
  return getStripe().subscriptions.retrieve(subscriptionId);
}

function billingIntervalLabel(
  interval: Stripe.Price.Recurring.Interval | null | undefined,
): string | null {
  if (interval === "year") return "Yearly";
  if (interval === "month") return "Monthly";
  return null;
}

/** Resolve who a billing email should go to from an invoice. */
async function resolveInvoiceRecipient(
  invoice: Stripe.Invoice,
): Promise<{ email: string; name: string | null } | null> {
  if (invoice.customer_email) {
    return { email: invoice.customer_email, name: invoice.customer_name ?? null };
  }
  const customerId =
    typeof invoice.customer === "string"
      ? invoice.customer
      : (invoice.customer?.id ?? null);
  if (!customerId) return null;
  try {
    const customer = await getStripe().customers.retrieve(customerId);
    if (!customer.deleted && customer.email) {
      return { email: customer.email, name: customer.name ?? null };
    }
  } catch (error) {
    console.error("[stripe-webhook] customer retrieve (email) failed:", error);
  }
  return null;
}

/**
 * Send the receipt (paid) or dunning (failed) email for an invoice. Best-effort:
 * any failure is logged and swallowed so a delivery problem never turns into a
 * webhook 500 (which would make Stripe retry and re-send the email).
 */
async function notifyInvoice(
  invoice: Stripe.Invoice,
  sub: Stripe.Subscription,
  kind: "paid" | "failed",
): Promise<void> {
  try {
    const recipient = await resolveInvoiceRecipient(invoice);
    if (!recipient) {
      console.warn(
        `[stripe-webhook] no recipient email for invoice ${invoice.id}; skipping ${kind} email.`,
      );
      return;
    }

    const item = sub.items.data[0];
    const planId = planForPriceId(item?.price?.id ?? null)?.plan ?? null;
    const planName = getPlan(planId)?.name ?? "your subscription";
    const intervalLabel = billingIntervalLabel(item?.price?.recurring?.interval);
    const { start, end } = subscriptionPeriod(sub);
    const billingUrl = `${siteConfig.url}/dashboard/billing`;

    if (kind === "paid") {
      // Skip $0 / fully-credited invoices — nothing was charged.
      if (invoice.amount_paid <= 0) return;
      await sendSubscriptionReceiptEmail({
        to: recipient.email,
        customerName: recipient.name,
        planName,
        amount: formatMoney(invoice.amount_paid, invoice.currency),
        intervalLabel,
        invoiceNumber: invoice.number,
        paidOn: toDate(invoice.status_transitions?.paid_at ?? invoice.created),
        periodStart: start,
        periodEnd: end,
        invoiceUrl: invoice.hosted_invoice_url ?? invoice.invoice_pdf,
        manageBillingUrl: billingUrl,
      });
    } else {
      await sendPaymentFailedEmail({
        to: recipient.email,
        customerName: recipient.name,
        planName,
        amount: formatMoney(invoice.amount_due, invoice.currency),
        updatePaymentUrl: invoice.hosted_invoice_url ?? billingUrl,
        nextAttempt: toDate(invoice.next_payment_attempt),
      });
    }
  } catch (error) {
    console.error(
      `[stripe-webhook] failed to send ${kind} email for invoice ${invoice.id}:`,
      error,
    );
  }
}

/**
 * Write an IN-APP notification to the local owner of a subscription (the user, or
 * an org's owners/admins). Best-effort — swallowed so a notification hiccup never
 * fails the webhook. Deep-links to the relevant billing page. No email fan-out:
 * invoice events already send a receipt/dunning email (Phase 14) and cancellation
 * is communicated by Stripe/portal.
 */
async function notifySubscriptionOwners(
  stripeSubscriptionId: string,
  input: {
    type: "BILLING_UPDATE" | "PAYMENT_FAILED";
    title: string;
    body?: string | null;
  },
): Promise<void> {
  try {
    const row = await db.subscription.findUnique({
      where: { stripeSubscriptionId },
      select: { userId: true, organizationId: true },
    });
    if (!row) return;

    if (row.userId) {
      await createNotification({ ...input, userId: row.userId, url: "/dashboard/billing" });
    } else if (row.organizationId) {
      const org = await db.organization.findUnique({
        where: { id: row.organizationId },
        select: { slug: true },
      });
      const url = org
        ? `/dashboard/organizations/${org.slug}/billing`
        : "/dashboard/billing";
      await notifyOrganizationManagers(row.organizationId, { ...input, url });
    }
  } catch (error) {
    console.error("[stripe-webhook] billing notification failed:", error);
  }
}

/** In-app billing notification mirroring the receipt/dunning email. */
async function notifyInvoiceInApp(
  invoice: Stripe.Invoice,
  sub: Stripe.Subscription,
  kind: "paid" | "failed",
): Promise<void> {
  const item = sub.items.data[0];
  const planId = planForPriceId(item?.price?.id ?? null)?.plan ?? null;
  const planName = getPlan(planId)?.name ?? "your subscription";

  if (kind === "paid") {
    if (invoice.amount_paid <= 0) return; // nothing charged
    await notifySubscriptionOwners(sub.id, {
      type: "BILLING_UPDATE",
      title: "Payment received",
      body: `Your ${planName} payment of ${formatMoney(invoice.amount_paid, invoice.currency)} was successful.`,
    });
  } else {
    await notifySubscriptionOwners(sub.id, {
      type: "PAYMENT_FAILED",
      title: "Payment failed",
      body: `We couldn't process your ${planName} payment of ${formatMoney(invoice.amount_due, invoice.currency)}. Please update your payment method.`,
    });
  }
}

/** Reconcile the subscription referenced by an invoice event, then notify. */
async function handleInvoice(
  invoice: Stripe.Invoice,
  kind: "paid" | "failed",
): Promise<void> {
  const sub = await retrieveInvoiceSubscription(invoice);
  if (!sub) return;
  await upsertSubscriptionFromStripe(sub);
  await notifyInvoice(invoice, sub, kind);
  await notifyInvoiceInApp(invoice, sub, kind);
}

/**
 * Handle a verified Stripe event. Only the billing lifecycle events are acted
 * on; everything else is ignored (returns without error so the route 200s).
 * Throwing here makes the route return 500 so Stripe retries.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "subscription") return;
      const subscriptionId =
        typeof session.subscription === "string"
          ? session.subscription
          : session.subscription?.id;
      if (!subscriptionId) return;
      const sub = await getStripe().subscriptions.retrieve(subscriptionId);
      await upsertSubscriptionFromStripe(sub);
      return;
    }

    case "customer.subscription.created":
    case "customer.subscription.updated": {
      await upsertSubscriptionFromStripe(
        event.data.object as Stripe.Subscription,
      );
      return;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      await upsertSubscriptionFromStripe(sub);
      // Best-effort in-app notice that the subscription ended.
      await notifySubscriptionOwners(sub.id, {
        type: "BILLING_UPDATE",
        title: "Subscription canceled",
        body: "Your subscription has been canceled. You can resubscribe anytime from your billing settings.",
      });
      return;
    }

    case "invoice.paid": {
      // Reconcile the subscription, then email a receipt (Phase 14).
      await handleInvoice(event.data.object as Stripe.Invoice, "paid");
      return;
    }

    case "invoice.payment_failed": {
      // The subscription status also flips to `past_due` via a
      // `customer.subscription.updated` event, but reconcile here too so the
      // local row is correct regardless of event ordering, then email a
      // dunning notice (Phase 14) so the owner can update their card.
      await handleInvoice(event.data.object as Stripe.Invoice, "failed");
      return;
    }

    default:
      // Unhandled event type — acknowledge without side effects.
      return;
  }
}
