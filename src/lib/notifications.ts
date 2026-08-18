import "server-only";

import { db } from "@/lib/db";
import { sendNotificationEmail } from "@/lib/mail";
import {
  categoryForType,
  EMAIL_PREF_BY_CATEGORY,
  MANDATORY_IN_APP,
  toNotificationDTOFields,
  type NotificationDTO,
  type NotificationTypeValue,
} from "@/lib/notifications-shared";
import {
  NotificationType,
  OrgRole,
  Prisma,
  UserStatus,
} from "@/generated/prisma/client";

/**
 * Notifications service (Phase 15, server-only) — the single write path for
 * every in-app notification, plus the read helpers the bell / inbox / API use.
 *
 * `createNotification()` is the reusable helper the brief mandates: every event
 * that raises a notification (org invite received/accepted, billing lifecycle,
 * moderation actions, contact replies…) routes through here so preference
 * gating and the optional email fan-out live in ONE place.
 *
 * Preference gating (respects the Phase 8 `NotificationPreference` model):
 *   - In-app: written when the recipient's `inAppEnabled` master switch is on.
 *     Account-critical types (`MANDATORY_IN_APP` — security alerts, moderation
 *     sanctions) are ALWAYS written — a user must not be able to hide a
 *     suspension notice from themselves.
 *   - Email (opt-in per call): sent only when `emailEnabled` (master) AND the
 *     per-category email column are both on. Callers that already send a
 *     dedicated transactional email (invite/receipt/reply) leave `email` off to
 *     avoid double-sending; new events (member joined, moderation) fan out.
 *
 * Reads are per-user; the DAL/actions enforce that a user only ever reads or
 * mutates their OWN notifications.
 */

/** Columns selected from `NotificationPreference` for gating. */
const PREF_SELECT = {
  inAppEnabled: true,
  emailEnabled: true,
  emailProduct: true,
  emailSecurity: true,
  emailBilling: true,
  emailOrganization: true,
  emailModeration: true,
  emailMarketing: true,
} as const;

type NotificationPrefs = {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  emailProduct: boolean;
  emailSecurity: boolean;
  emailBilling: boolean;
  emailOrganization: boolean;
  emailModeration: boolean;
  emailMarketing: boolean;
};

/** Mirrors the `NotificationPreference` model defaults (used when no row exists). */
const DEFAULT_PREFS: NotificationPrefs = {
  inAppEnabled: true,
  emailEnabled: true,
  emailProduct: true,
  emailSecurity: true,
  emailBilling: true,
  emailOrganization: true,
  emailModeration: true,
  emailMarketing: false,
};

export interface CreateNotificationInput {
  /** Recipient user id. */
  userId: string;
  type: NotificationTypeValue;
  title: string;
  body?: string | null;
  /** In-app deep link (and email CTA target). */
  url?: string | null;
  /** Optional structured payload stored on the row. */
  data?: Prisma.InputJsonValue | null;
  /**
   * Also fan out to email, gated on the recipient's email preferences. Pass
   * `true` for the default template or an object to customize the CTA label.
   * Defaults to `false`.
   */
  email?: boolean | { ctaLabel?: string };
}

export interface CreateNotificationResult {
  /** An in-app row was written. */
  inApp: boolean;
  /** A fan-out email was dispatched (or console-logged when Resend is unset). */
  email: boolean;
}

/**
 * Create a single notification for one recipient, honoring their preferences.
 * Never throws for an unknown/deleted recipient — returns `{inApp:false}` so
 * callers (including the Stripe webhook) can fire-and-forget safely.
 */
export async function createNotification(
  input: CreateNotificationInput,
): Promise<CreateNotificationResult> {
  const recipient = await db.user.findUnique({
    where: { id: input.userId },
    select: {
      id: true,
      email: true,
      name: true,
      status: true,
      notificationPreference: { select: PREF_SELECT },
    },
  });

  // No such user, or a scrubbed/deleted account: nothing to deliver.
  if (!recipient || recipient.status === UserStatus.DELETED) {
    return { inApp: false, email: false };
  }

  const prefs: NotificationPrefs = recipient.notificationPreference ?? DEFAULT_PREFS;
  const category = categoryForType(input.type);
  const mandatory = MANDATORY_IN_APP.has(input.type);

  // --- In-app ---------------------------------------------------------------
  let inApp = false;
  if (mandatory || prefs.inAppEnabled) {
    await db.notification.create({
      data: {
        userId: recipient.id,
        type: input.type as NotificationType,
        title: input.title,
        body: input.body ?? null,
        url: input.url ?? null,
        ...(input.data != null ? { data: input.data } : {}),
      },
    });
    inApp = true;
  }

  // --- Email fan-out (opt-in, preference-gated) -----------------------------
  let email = false;
  if (input.email) {
    const emailAllowed =
      Boolean(recipient.email) &&
      prefs.emailEnabled &&
      prefs[EMAIL_PREF_BY_CATEGORY[category]];

    if (emailAllowed) {
      const ctaLabel =
        typeof input.email === "object" ? input.email.ctaLabel : undefined;
      try {
        const res = await sendNotificationEmail({
          to: recipient.email,
          name: recipient.name,
          title: input.title,
          body: input.body ?? null,
          url: input.url ?? null,
          ctaLabel,
          category,
        });
        email = res.sent;
      } catch (error) {
        // Delivery must never break the originating flow (webhook/action).
        console.error("[notifications] email fan-out failed:", error);
      }
    }
  }

  return { inApp, email };
}

/** Fan a single notification out to many recipients (deduped). Best-effort. */
export async function createNotifications(
  userIds: readonly string[],
  input: Omit<CreateNotificationInput, "userId">,
): Promise<void> {
  const unique = [...new Set(userIds)].filter(Boolean);
  if (unique.length === 0) return;
  await Promise.all(
    unique.map((userId) => createNotification({ ...input, userId })),
  );
}

/**
 * Notify an organization's managers (OWNER + ADMIN) — e.g. when a member joins.
 * `excludeUserId` skips the actor so people aren't notified about their own act.
 */
export async function notifyOrganizationManagers(
  organizationId: string,
  input: Omit<CreateNotificationInput, "userId">,
  options?: { excludeUserId?: string },
): Promise<void> {
  const managers = await db.membership.findMany({
    where: {
      organizationId,
      role: { in: [OrgRole.OWNER, OrgRole.ADMIN] },
      ...(options?.excludeUserId ? { userId: { not: options.excludeUserId } } : {}),
    },
    select: { userId: true },
  });
  await createNotifications(
    managers.map((m) => m.userId),
    input,
  );
}

// ---------------------------------------------------------------------------
// Reads (per-user; ownership enforced by the caller passing the current user id)
// ---------------------------------------------------------------------------

const DTO_SELECT = {
  id: true,
  type: true,
  title: true,
  body: true,
  url: true,
  readAt: true,
  createdAt: true,
} as const;

/** Count of the user's unread notifications (drives the bell badge). */
export function getUnreadNotificationCount(userId: string): Promise<number> {
  return db.notification.count({ where: { userId, readAt: null } });
}

/** The user's most recent notifications, newest first, as serializable DTOs. */
export async function getRecentNotifications(
  userId: string,
  limit = 8,
): Promise<NotificationDTO[]> {
  const rows = await db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: DTO_SELECT,
  });
  return rows.map(toNotificationDTOFields);
}

/** A larger page of the user's notifications for the full inbox page. */
export async function listNotifications(
  userId: string,
  limit = 50,
): Promise<NotificationDTO[]> {
  const rows = await db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: DTO_SELECT,
  });
  return rows.map(toNotificationDTOFields);
}

/** Combined `{ unreadCount, items }` for the topbar bell + the API route. */
export async function getNotificationSummary(
  userId: string,
  limit = 8,
): Promise<{ unreadCount: number; items: NotificationDTO[] }> {
  const [unreadCount, items] = await Promise.all([
    getUnreadNotificationCount(userId),
    getRecentNotifications(userId, limit),
  ]);
  return { unreadCount, items };
}
