"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/dal";
import { writeAuditLog } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { otherActiveAdminsExist } from "@/lib/admin";
import {
  cancelSubscriptionsForOrganization,
  cancelSubscriptionsForUser,
} from "@/lib/billing";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { upsertSubscriptionFromStripe } from "@/lib/stripe-webhook";
import { sendContactReplyEmail } from "@/lib/mail";
import {
  appSettingSchema,
  banUserSchema,
  contactReplySchema,
  contactStatusSchema,
  featureFlagSchema,
  suspendUserSchema,
  updateFeatureFlagSchema,
  updateUserRoleSchema,
  type AdminActionResult,
  type AppSettingInput,
  type BanUserInput,
  type ContactReplyInput,
  type ContactStatusInput,
  type FeatureFlagInput,
  type SuspendUserInput,
  type UpdateFeatureFlagInput,
  type UpdateUserRoleInput,
} from "@/lib/validations/admin";
import {
  NotificationType,
  PlatformRole,
  Prisma,
  UserStatus,
} from "@/generated/prisma/client";

/**
 * Admin Server Actions (Phase 11).
 *
 * SECURITY CONTRACT — every action here:
 *   1. re-verifies the ADMIN platform role via the DAL (`requireAdmin()`), because
 *      the proxy does NOT protect Server Actions and a session cookie can POST
 *      here directly;
 *   2. re-validates its input with zod (never trusts the client form);
 *   3. writes an `AuditLog` entry via `writeAuditLog()` after the mutation;
 *   4. guards platform invariants — an admin can never strip their own access or
 *      remove/demote the LAST active admin (self-lockout / bricking guard).
 *
 * Actions return a discriminated `AdminActionResult` (RHF/toast friendly).
 */

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const flat = z.flattenError(error);
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(flat.fieldErrors)) {
    if (Array.isArray(value) && value.length > 0) out[key] = value as string[];
  }
  return out;
}

/** Load the target user for a moderation action + run shared self/target guards. */
async function loadTargetUser(
  adminId: string,
  userId: string,
): Promise<
  | { ok: true; target: { id: string; role: PlatformRole; status: UserStatus; email: string; name: string | null } }
  | { ok: false; result: AdminActionResult }
> {
  if (typeof userId !== "string" || userId.length === 0) {
    return { ok: false, result: { ok: false, message: "Invalid user." } };
  }
  if (userId === adminId) {
    return {
      ok: false,
      result: {
        ok: false,
        message:
          "You can't perform admin actions on your own account. Use Account settings instead.",
      },
    };
  }
  const target = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true, email: true, name: true },
  });
  if (!target) {
    return { ok: false, result: { ok: false, message: "User not found." } };
  }
  if (target.status === UserStatus.DELETED) {
    return {
      ok: false,
      result: { ok: false, message: "This account has been deleted." },
    };
  }
  return { ok: true, target };
}

// ---------------------------------------------------------------------------
// Users — role
// ---------------------------------------------------------------------------

export async function updateUserRoleAction(
  userId: string,
  input: UpdateUserRoleInput,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const parsed = updateUserRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const nextRole = parsed.data.role as PlatformRole;

  const loaded = await loadTargetUser(admin.id, userId);
  if (!loaded.ok) return loaded.result;
  const { target } = loaded;

  if (target.role === nextRole) {
    return { ok: false, message: `Already ${nextRole}.` };
  }

  // Never demote the last active admin.
  if (
    target.role === PlatformRole.ADMIN &&
    nextRole !== PlatformRole.ADMIN &&
    !(await otherActiveAdminsExist(target.id))
  ) {
    return {
      ok: false,
      message: "This is the last active admin. Promote another admin first.",
    };
  }

  await db.user.update({ where: { id: target.id }, data: { role: nextRole } });

  await writeAuditLog({
    action: "user.role.update",
    actorId: admin.id,
    targetType: "user",
    targetId: target.id,
    metadata: { from: target.role, to: nextRole, email: target.email },
  });

  revalidatePath("/admin", "layout");
  return { ok: true, message: `Role changed to ${nextRole}.` };
}

// ---------------------------------------------------------------------------
// Users — suspend / ban / reinstate
// ---------------------------------------------------------------------------

export async function suspendUserAction(
  userId: string,
  input: SuspendUserInput,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const parsed = suspendUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const loaded = await loadTargetUser(admin.id, userId);
  if (!loaded.ok) return loaded.result;
  const { target } = loaded;

  if (
    target.role === PlatformRole.ADMIN &&
    !(await otherActiveAdminsExist(target.id))
  ) {
    return {
      ok: false,
      message: "You can't suspend the last active admin.",
    };
  }

  const suspendedUntil = parsed.data.durationDays
    ? new Date(Date.now() + parsed.data.durationDays * 24 * 60 * 60 * 1000)
    : null;

  await db.user.update({
    where: { id: target.id },
    data: {
      status: UserStatus.SUSPENDED,
      suspendedUntil,
      bannedAt: null,
      // Force a re-auth everywhere (Phase 8 token-version mechanism).
      sessionsInvalidatedAt: new Date(),
    },
  });

  await writeAuditLog({
    action: "user.suspend",
    actorId: admin.id,
    targetType: "user",
    targetId: target.id,
    metadata: {
      email: target.email,
      until: suspendedUntil?.toISOString() ?? null,
      reason: parsed.data.reason ?? null,
    },
  });

  revalidatePath("/admin", "layout");
  return {
    ok: true,
    message: suspendedUntil
      ? `Suspended until ${suspendedUntil.toLocaleDateString()}.`
      : "Suspended indefinitely.",
  };
}

export async function banUserAction(
  userId: string,
  input: BanUserInput,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const parsed = banUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const loaded = await loadTargetUser(admin.id, userId);
  if (!loaded.ok) return loaded.result;
  const { target } = loaded;

  if (
    target.role === PlatformRole.ADMIN &&
    !(await otherActiveAdminsExist(target.id))
  ) {
    return { ok: false, message: "You can't ban the last active admin." };
  }

  await db.user.update({
    where: { id: target.id },
    data: {
      status: UserStatus.BANNED,
      bannedAt: new Date(),
      suspendedUntil: null,
      // BANNED accounts must lose every session (the DAL also nulls them out).
      sessionsInvalidatedAt: new Date(),
    },
  });

  await writeAuditLog({
    action: "user.ban",
    actorId: admin.id,
    targetType: "user",
    targetId: target.id,
    metadata: { email: target.email, reason: parsed.data.reason ?? null },
  });

  revalidatePath("/admin", "layout");
  return { ok: true, message: "User banned." };
}

export async function reinstateUserAction(
  userId: string,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const loaded = await loadTargetUser(admin.id, userId);
  if (!loaded.ok) return loaded.result;
  const { target } = loaded;

  if (target.status === UserStatus.ACTIVE) {
    return { ok: false, message: "This account is already active." };
  }

  await db.user.update({
    where: { id: target.id },
    data: {
      status: UserStatus.ACTIVE,
      suspendedUntil: null,
      bannedAt: null,
    },
  });

  await writeAuditLog({
    action: "user.reinstate",
    actorId: admin.id,
    targetType: "user",
    targetId: target.id,
    metadata: { email: target.email, from: target.status },
  });

  revalidatePath("/admin", "layout");
  return { ok: true, message: "Account reinstated." };
}

// ---------------------------------------------------------------------------
// Users — soft delete (admin-initiated; mirrors the self-serve account delete)
// ---------------------------------------------------------------------------

export async function softDeleteUserAction(
  userId: string,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const loaded = await loadTargetUser(admin.id, userId);
  if (!loaded.ok) return loaded.result;
  const { target } = loaded;

  if (
    target.role === PlatformRole.ADMIN &&
    !(await otherActiveAdminsExist(target.id))
  ) {
    return { ok: false, message: "You can't delete the last active admin." };
  }

  // Cancel Stripe subscriptions at the provider first (best-effort seam).
  await cancelSubscriptionsForUser(target.id);

  const now = new Date();
  const tombstoneEmail = `deleted+${target.id}@deleted.invalid`;

  // Record the deletion BEFORE the cascade (metadata keeps the original email).
  await writeAuditLog({
    action: "user.delete.admin",
    actorId: admin.id,
    targetType: "user",
    targetId: target.id,
    metadata: { email: target.email, name: target.name },
  });

  await db.$transaction([
    db.subscription.deleteMany({ where: { userId: target.id } }),
    db.session.deleteMany({ where: { userId: target.id } }),
    db.account.deleteMany({ where: { userId: target.id } }),
    db.membership.deleteMany({ where: { userId: target.id } }),
    db.notification.deleteMany({ where: { userId: target.id } }),
    db.notificationPreference.deleteMany({ where: { userId: target.id } }),
    db.apiKey.deleteMany({ where: { userId: target.id } }),
    db.passwordResetToken.deleteMany({ where: { userId: target.id } }),
    db.user.update({
      where: { id: target.id },
      data: {
        status: UserStatus.DELETED,
        deletedAt: now,
        sessionsInvalidatedAt: now,
        name: null,
        image: null,
        passwordHash: null,
        email: tombstoneEmail,
        emailVerified: null,
        stripeCustomerId: null,
      },
    }),
  ]);

  revalidatePath("/admin", "layout");
  return { ok: true, message: "Account deleted." };
}

// ---------------------------------------------------------------------------
// Organizations — delete (reuses the Phase 9 teardown seam)
// ---------------------------------------------------------------------------

export async function deleteOrganizationAction(
  organizationId: string,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (typeof organizationId !== "string" || organizationId.length === 0) {
    return { ok: false, message: "Invalid organization." };
  }

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, name: true, slug: true },
  });
  if (!org) return { ok: false, message: "Organization not found." };

  // SEAM (Phase 10 — Stripe): cancel org subscriptions at the provider first.
  await cancelSubscriptionsForOrganization(org.id);

  // Audit before the cascade nulls the row's org link.
  await writeAuditLog({
    action: "org.delete.admin",
    actorId: admin.id,
    organizationId: org.id,
    targetType: "organization",
    targetId: org.id,
    metadata: { name: org.name, slug: org.slug },
  });

  // Cascade removes memberships, invitations, org posts, subscriptions, api keys.
  await db.organization.delete({ where: { id: org.id } });

  revalidatePath("/admin", "layout");
  return { ok: true, message: `“${org.name}” was deleted.` };
}

// ---------------------------------------------------------------------------
// Subscriptions — best-effort reconcile from Stripe
// ---------------------------------------------------------------------------

/**
 * Reconcile the local `Subscription` table from Stripe. The webhook is the
 * source of truth in normal operation; this is a manual "resync" for drift.
 * No-op with a notice when Stripe is unconfigured (keys are blank in this repo).
 */
export async function syncSubscriptionsFromStripeAction(): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  if (!isStripeConfigured()) {
    await writeAuditLog({
      action: "subscription.sync",
      actorId: admin.id,
      targetType: "subscription",
      metadata: { result: "skipped_unconfigured" },
    });
    return {
      ok: false,
      message:
        "Stripe isn't configured. Add STRIPE_SECRET_KEY to enable live sync — local data is served by the webhook.",
    };
  }

  const stripe = getStripe();
  const rows = await db.subscription.findMany({
    where: { stripeSubscriptionId: { not: null } },
    select: { stripeSubscriptionId: true },
  });

  let synced = 0;
  let failed = 0;
  for (const row of rows) {
    if (!row.stripeSubscriptionId) continue;
    try {
      const sub = await stripe.subscriptions.retrieve(row.stripeSubscriptionId);
      await upsertSubscriptionFromStripe(sub);
      synced += 1;
    } catch (error) {
      failed += 1;
      console.error("[admin] subscription sync failed:", row.stripeSubscriptionId, error);
    }
  }

  await writeAuditLog({
    action: "subscription.sync",
    actorId: admin.id,
    targetType: "subscription",
    metadata: { synced, failed, total: rows.length },
  });

  revalidatePath("/admin", "layout");
  return {
    ok: true,
    message: `Synced ${synced} subscription${synced === 1 ? "" : "s"} from Stripe${
      failed ? ` (${failed} failed)` : ""
    }.`,
  };
}

// ---------------------------------------------------------------------------
// Feature flags — CRUD + toggle
// ---------------------------------------------------------------------------

export async function createFeatureFlagAction(
  input: FeatureFlagInput,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const parsed = featureFlagSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const data = parsed.data;

  const exists = await db.featureFlag.findUnique({
    where: { key: data.key },
    select: { id: true },
  });
  if (exists) {
    return { ok: false, fieldErrors: { key: ["That key already exists."] } };
  }

  const flag = await db.featureFlag.create({
    data: {
      key: data.key,
      name: data.name || null,
      description: data.description || null,
      enabled: data.enabled,
      rolloutPercentage: data.rolloutPercentage,
    },
  });

  await writeAuditLog({
    action: "flag.create",
    actorId: admin.id,
    targetType: "feature_flag",
    targetId: flag.id,
    metadata: { key: flag.key, enabled: flag.enabled },
  });

  revalidatePath("/admin/flags");
  return { ok: true, message: `Flag “${flag.key}” created.` };
}

export async function updateFeatureFlagAction(
  id: string,
  input: UpdateFeatureFlagInput,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const parsed = updateFeatureFlagSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const data = parsed.data;

  const flag = await db.featureFlag.findUnique({
    where: { id },
    select: { id: true, key: true },
  });
  if (!flag) return { ok: false, message: "Flag not found." };

  await db.featureFlag.update({
    where: { id },
    data: {
      name: data.name || null,
      description: data.description || null,
      enabled: data.enabled,
      rolloutPercentage: data.rolloutPercentage,
    },
  });

  await writeAuditLog({
    action: "flag.update",
    actorId: admin.id,
    targetType: "feature_flag",
    targetId: flag.id,
    metadata: { key: flag.key, enabled: data.enabled, rollout: data.rolloutPercentage },
  });

  revalidatePath("/admin/flags");
  return { ok: true, message: `Flag “${flag.key}” updated.` };
}

export async function toggleFeatureFlagAction(
  id: string,
  enabled: boolean,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const flag = await db.featureFlag.findUnique({
    where: { id },
    select: { id: true, key: true },
  });
  if (!flag) return { ok: false, message: "Flag not found." };

  await db.featureFlag.update({
    where: { id },
    data: { enabled: Boolean(enabled) },
  });

  await writeAuditLog({
    action: "flag.toggle",
    actorId: admin.id,
    targetType: "feature_flag",
    targetId: flag.id,
    metadata: { key: flag.key, enabled: Boolean(enabled) },
  });

  revalidatePath("/admin/flags");
  return {
    ok: true,
    message: `“${flag.key}” ${enabled ? "enabled" : "disabled"}.`,
  };
}

export async function deleteFeatureFlagAction(
  id: string,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const flag = await db.featureFlag.findUnique({
    where: { id },
    select: { id: true, key: true },
  });
  if (!flag) return { ok: false, message: "Flag not found." };

  await db.featureFlag.delete({ where: { id } });

  await writeAuditLog({
    action: "flag.delete",
    actorId: admin.id,
    targetType: "feature_flag",
    targetId: flag.id,
    metadata: { key: flag.key },
  });

  revalidatePath("/admin/flags");
  return { ok: true, message: `Flag “${flag.key}” deleted.` };
}

// ---------------------------------------------------------------------------
// App settings — upsert / delete
// ---------------------------------------------------------------------------

/** Parse a raw editor value as JSON, falling back to the plain string. */
function parseSettingValue(raw: string): Prisma.InputJsonValue {
  try {
    return JSON.parse(raw) as Prisma.InputJsonValue;
  } catch {
    return raw;
  }
}

export async function upsertAppSettingAction(
  input: AppSettingInput,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const parsed = appSettingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const data = parsed.data;
  const value = parseSettingValue(data.value);

  const existing = await db.appSetting.findUnique({
    where: { key: data.key },
    select: { id: true },
  });

  const setting = await db.appSetting.upsert({
    where: { key: data.key },
    create: {
      key: data.key,
      value,
      description: data.description || null,
      updatedById: admin.id,
    },
    update: {
      value,
      description: data.description || null,
      updatedById: admin.id,
    },
  });

  await writeAuditLog({
    action: existing ? "setting.update" : "setting.create",
    actorId: admin.id,
    targetType: "app_setting",
    targetId: setting.id,
    metadata: { key: setting.key },
  });

  revalidatePath("/admin/settings");
  return {
    ok: true,
    message: `Setting “${setting.key}” ${existing ? "updated" : "created"}.`,
  };
}

export async function deleteAppSettingAction(
  id: string,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const setting = await db.appSetting.findUnique({
    where: { id },
    select: { id: true, key: true },
  });
  if (!setting) return { ok: false, message: "Setting not found." };

  await db.appSetting.delete({ where: { id } });

  await writeAuditLog({
    action: "setting.delete",
    actorId: admin.id,
    targetType: "app_setting",
    targetId: setting.id,
    metadata: { key: setting.key },
  });

  revalidatePath("/admin/settings");
  return { ok: true, message: `Setting “${setting.key}” deleted.` };
}

// ---------------------------------------------------------------------------
// Contact inbox — status transitions (Phase 13 adds reply-by-email)
// ---------------------------------------------------------------------------

export async function updateContactStatusAction(
  id: string,
  input: ContactStatusInput,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const parsed = contactStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid status." };
  }
  const status = parsed.data.status;

  const message = await db.contactMessage.findUnique({
    where: { id },
    select: { id: true, status: true, email: true },
  });
  if (!message) return { ok: false, message: "Message not found." };

  await db.contactMessage.update({
    where: { id },
    data: {
      status,
      // Stamp responder when marking responded (Phase 13 will send the reply).
      ...(status === "RESPONDED"
        ? { respondedById: admin.id, respondedAt: new Date() }
        : {}),
    },
  });

  await writeAuditLog({
    action: "contact.status.update",
    actorId: admin.id,
    targetType: "contact_message",
    targetId: message.id,
    metadata: { from: message.status, to: status, email: message.email },
  });

  revalidatePath("/admin/contact");
  revalidatePath(`/admin/contact/${id}`);
  return { ok: true, message: `Marked ${status.toLowerCase()}.` };
}

/**
 * Reply to a contact message by email (Resend-backed; replaces the Phase 11
 * `mailto:` seam). Sends the reply to the submitter, marks the thread RESPONDED,
 * notifies the sender in-app if they have an account, and audits the action.
 * `sendContactReplyEmail` never throws — when Resend is unconfigured it
 * console-logs the email, so the reply is still recorded.
 */
export async function replyToContactMessageAction(
  id: string,
  input: ContactReplyInput,
): Promise<AdminActionResult> {
  const admin = await requireAdmin();

  const parsed = contactReplySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const message = await db.contactMessage.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      subject: true,
      message: true,
      userId: true,
    },
  });
  if (!message) return { ok: false, message: "Message not found." };

  const delivery = await sendContactReplyEmail(message.email, {
    name: message.name,
    subject: message.subject,
    body: parsed.data.body,
    originalMessage: message.message,
  });

  await db.contactMessage.update({
    where: { id },
    data: {
      status: "RESPONDED",
      respondedById: admin.id,
      respondedAt: new Date(),
    },
  });

  // In-app notification when the sender is a registered user (Phase 15 service).
  // Email is already sent above via sendContactReplyEmail, so no fan-out here.
  if (message.userId) {
    await createNotification({
      userId: message.userId,
      type: NotificationType.CONTACT_REPLY,
      title: "We replied to your message",
      body: parsed.data.body.slice(0, 280),
      url: "/dashboard/notifications",
    });
  }

  await writeAuditLog({
    action: "contact.reply",
    actorId: admin.id,
    targetType: "contact_message",
    targetId: message.id,
    metadata: { email: message.email, delivered: delivery.sent },
  });

  revalidatePath("/admin/contact");
  revalidatePath(`/admin/contact/${id}`);
  return {
    ok: true,
    message: delivery.sent
      ? "Reply sent and thread marked responded."
      : "Reply recorded and marked responded (email is console-logged until Resend is configured).",
  };
}
