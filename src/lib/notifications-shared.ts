/**
 * Notification metadata shared by BOTH server and client code (Phase 15).
 *
 * This module is intentionally **pure** — no `server-only`, no React, no Prisma
 * runtime import — so it can be imported from Client Components (the bell, the
 * inbox list) AND the server-only helper (`src/lib/notifications.ts`).
 *
 * Following the codebase convention (see `validations/admin.ts`), the enum is
 * mirrored here as a string-literal union rather than importing the generated
 * Prisma enum into client bundles. The values match `NotificationType` in
 * `prisma/schema.prisma` exactly, so the server's `NotificationType` (also a
 * union of these string literals) is assignable in both directions.
 */

/** Mirror of the Prisma `NotificationType` enum (order matches the schema). */
export const NOTIFICATION_TYPES = [
  "GENERIC",
  "WELCOME",
  "SECURITY_ALERT",
  "ORG_INVITATION",
  "ORG_MEMBER_JOINED",
  "BILLING_UPDATE",
  "PAYMENT_FAILED",
  "MODERATION_ACTION",
  "REPORT_UPDATE",
  "CONTACT_REPLY",
] as const;

export type NotificationTypeValue = (typeof NOTIFICATION_TYPES)[number];

/**
 * A preference/display category. Each notification type belongs to exactly one
 * category, which maps to a per-category email opt-in on `NotificationPreference`
 * and drives the icon/tint shown in the UI.
 */
export type NotificationCategory =
  | "product"
  | "security"
  | "billing"
  | "organization"
  | "moderation";

/** The `NotificationPreference` boolean columns (Phase 8 model). */
export type EmailPreferenceField =
  | "emailProduct"
  | "emailSecurity"
  | "emailBilling"
  | "emailOrganization"
  | "emailModeration"
  | "emailMarketing";

/** type → category. Keep in sync with new `NotificationType` values. */
export const CATEGORY_BY_TYPE: Record<NotificationTypeValue, NotificationCategory> = {
  GENERIC: "product",
  WELCOME: "product",
  SECURITY_ALERT: "security",
  ORG_INVITATION: "organization",
  ORG_MEMBER_JOINED: "organization",
  BILLING_UPDATE: "billing",
  PAYMENT_FAILED: "billing",
  MODERATION_ACTION: "moderation",
  REPORT_UPDATE: "moderation",
  CONTACT_REPLY: "product",
};

/** category → the `NotificationPreference` email column that gates its emails. */
export const EMAIL_PREF_BY_CATEGORY: Record<
  NotificationCategory,
  EmailPreferenceField
> = {
  product: "emailProduct",
  security: "emailSecurity",
  billing: "emailBilling",
  organization: "emailOrganization",
  moderation: "emailModeration",
};

/**
 * Account-critical types that are ALWAYS delivered in-app, even when the user has
 * turned the in-app master switch off. A person must not be able to hide a
 * security alert or a moderation sanction (warning/suspension) from themselves.
 * The in-app master switch (`inAppEnabled`) only silences everything else.
 */
export const MANDATORY_IN_APP: ReadonlySet<NotificationTypeValue> = new Set([
  "SECURITY_ALERT",
  "MODERATION_ACTION",
]);

/** Human labels for each category (badge text / grouping). */
export const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  product: "Product",
  security: "Security",
  billing: "Billing",
  organization: "Organization",
  moderation: "Moderation",
};

export function categoryForType(type: NotificationTypeValue): NotificationCategory {
  return CATEGORY_BY_TYPE[type] ?? "product";
}

/**
 * Serializable notification shape passed to Client Components and returned by the
 * `/api/notifications` route (dates as ISO strings so it survives JSON transport).
 */
export interface NotificationDTO {
  id: string;
  type: NotificationTypeValue;
  title: string;
  body: string | null;
  url: string | null;
  read: boolean;
  createdAt: string;
}

/** The persisted row fields the DTO is built from (structural — no Prisma import). */
export interface NotificationRowFields {
  id: string;
  type: string;
  title: string;
  body: string | null;
  url: string | null;
  readAt: Date | null;
  createdAt: Date;
}

/** Map a persisted notification row to its serializable DTO. */
export function toNotificationDTOFields(row: NotificationRowFields): NotificationDTO {
  return {
    id: row.id,
    type: row.type as NotificationTypeValue,
    title: row.title,
    body: row.body,
    url: row.url,
    read: row.readAt !== null,
    createdAt: row.createdAt.toISOString(),
  };
}
