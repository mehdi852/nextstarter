import {
  Bell,
  CreditCard,
  Flag,
  Gavel,
  MailPlus,
  MessageSquareReply,
  ShieldAlert,
  Sparkles,
  TriangleAlert,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import {
  categoryForType,
  type NotificationCategory,
  type NotificationTypeValue,
} from "@/lib/notifications-shared";

/**
 * Client-safe presentation metadata for notifications (icon + tinted chip).
 * Pure/no server imports so the bell and inbox can render each row consistently.
 */

/**
 * type → icon. Exposed as a const map (not a function returning a component) so
 * consumers can index it directly — `const Icon = NOTIFICATION_ICON[type]` —
 * which the React Compiler lint allows (a function that returns a component would
 * be flagged as "creating a component during render").
 */
export const NOTIFICATION_ICON: Record<NotificationTypeValue, LucideIcon> = {
  GENERIC: Bell,
  WELCOME: Sparkles,
  SECURITY_ALERT: ShieldAlert,
  ORG_INVITATION: MailPlus,
  ORG_MEMBER_JOINED: UserPlus,
  BILLING_UPDATE: CreditCard,
  PAYMENT_FAILED: TriangleAlert,
  MODERATION_ACTION: Gavel,
  REPORT_UPDATE: Flag,
  CONTACT_REPLY: MessageSquareReply,
};

/** Tailwind classes for the icon chip, keyed by category (light + dark). */
const CHIP_BY_CATEGORY: Record<NotificationCategory, string> = {
  product: "bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300",
  security: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  billing: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  organization:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  moderation: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

export function notificationChipClass(type: NotificationTypeValue): string {
  return CHIP_BY_CATEGORY[categoryForType(type)];
}
