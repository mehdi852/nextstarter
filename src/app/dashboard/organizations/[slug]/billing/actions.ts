"use server";

import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { requireOrgPermission } from "@/lib/dal";
import { BILLING_UNCONFIGURED_MESSAGE, isStripeConfigured } from "@/lib/stripe";
import { createBillingPortalSession, createOrgCheckout } from "@/lib/checkout";
import { getPlan, type BillingCycle, type PlanId } from "@/lib/plans";

/**
 * Organization billing Server Actions (Phase 10).
 *
 * Both re-authorize with `requireOrgPermission(orgId, "org.billing.manage")`
 * (OWNER-only) — the proxy does NOT protect Server Actions, and the hidden
 * `organizationId` in the form is attacker-controllable, so the gate is the real
 * boundary. Checkout/portal are org-scoped (their subscription is attached to
 * `Organization.stripeCustomerId`, `Subscription.organizationId`).
 */
export async function startOrgCheckoutAction(
  formData: FormData,
): Promise<void> {
  const organizationId = String(formData.get("organizationId") ?? "");
  const planRaw = formData.get("plan");
  const cycleRaw = formData.get("interval");
  const cycle: BillingCycle = cycleRaw === "annual" ? "annual" : "monthly";

  const { user } = await requireOrgPermission(
    organizationId,
    "org.billing.manage",
  );

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, name: true, slug: true, stripeCustomerId: true },
  });
  if (!org) redirect("/dashboard/organizations");

  const plan = getPlan(typeof planRaw === "string" ? planRaw : null);
  const billingBase = `/dashboard/organizations/${org.slug}/billing`;
  if (!plan || !plan.checkout) redirect(billingBase);

  const result = await createOrgCheckout(org, {
    planId: plan.id as PlanId,
    cycle,
    actingUserEmail: user.email,
    successPath: `${billingBase}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancelPath: `${billingBase}?checkout=canceled`,
  });

  if (result.ok) redirect(result.url);
  redirect(`${billingBase}?checkout=${result.reason}`);
}

/**
 * Open the Stripe Customer Portal for an organization. Redirects to Stripe on
 * success; otherwise returns a message the client toasts.
 */
export async function openOrgBillingPortalAction(
  organizationId: string,
): Promise<{ ok: false; message: string }> {
  await requireOrgPermission(organizationId, "org.billing.manage");

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { slug: true, stripeCustomerId: true },
  });
  if (!org) return { ok: false, message: "Organization not found." };

  if (!isStripeConfigured()) {
    return { ok: false, message: BILLING_UNCONFIGURED_MESSAGE };
  }
  if (!org.stripeCustomerId) {
    return {
      ok: false,
      message: "No billing account yet — start a plan to manage billing.",
    };
  }

  const result = await createBillingPortalSession(
    org.stripeCustomerId,
    `/dashboard/organizations/${org.slug}/billing`,
  );
  if (result.ok) redirect(result.url);
  return { ok: false, message: result.message };
}
