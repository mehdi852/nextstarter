import { z } from "zod";

/**
 * Shared, client-safe zod schemas + display helpers for the Admin panel
 * (Phase 11). Imported on BOTH sides: react-hook-form / client tables AND
 * re-validated inside every admin Server Action (defense in depth — the proxy
 * does not protect Server Actions, so each one re-checks `requireAdmin()` and
 * re-parses its input).
 *
 * This module is pure (no DB, no `server-only`, no Prisma client import) so the
 * admin Client Components can import the schemas + label/badge helpers directly.
 * The string-literal enums intentionally mirror the Prisma enums by value rather
 * than importing them (keeps the client bundle free of the server Prisma client).
 */

import type { badgeVariants } from "@/components/ui/badge";
import type { VariantProps } from "class-variance-authority";

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

// --- Enum value mirrors (match prisma/schema.prisma) -------------------------

export const PLATFORM_ROLES = ["USER", "MODERATOR", "ADMIN"] as const;
export type PlatformRoleValue = (typeof PLATFORM_ROLES)[number];

export const USER_STATUSES = ["ACTIVE", "SUSPENDED", "BANNED", "DELETED"] as const;
export type UserStatusValue = (typeof USER_STATUSES)[number];

export const CONTACT_STATUSES = [
  "NEW",
  "READ",
  "RESPONDED",
  "SPAM",
  "CLOSED",
] as const;
export type ContactStatusValue = (typeof CONTACT_STATUSES)[number];

export const REPORT_STATUSES = ["OPEN", "RESOLVED", "DISMISSED"] as const;
export type ReportStatusValue = (typeof REPORT_STATUSES)[number];

// --- Schemas -----------------------------------------------------------------

export const updateUserRoleSchema = z.object({
  role: z.enum(PLATFORM_ROLES),
});
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;

export const suspendUserSchema = z.object({
  /** Suspension length in days. Omitted = indefinite (until an admin lifts it). */
  durationDays: z.coerce
    .number()
    .int()
    .min(1, { message: "At least 1 day." })
    .max(3650, { message: "At most 3650 days." })
    .optional(),
  reason: z.string().trim().max(500).optional(),
});
export type SuspendUserInput = z.infer<typeof suspendUserSchema>;

export const banUserSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type BanUserInput = z.infer<typeof banUserSchema>;

/** Feature-flag key: lowercase alphanumerics with `. _ -` separators. */
const KEY_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/;

export const featureFlagKeySchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, { message: "Key must be at least 2 characters." })
  .max(60, { message: "Key must be at most 60 characters." })
  .regex(KEY_PATTERN, {
    message: "Use lowercase letters, numbers, and . _ - separators.",
  });

export const featureFlagSchema = z.object({
  key: featureFlagKeySchema,
  name: z.string().trim().max(80).optional(),
  description: z.string().trim().max(500).optional(),
  enabled: z.boolean().default(false),
  rolloutPercentage: z.coerce
    .number()
    .int()
    .min(0, { message: "0–100." })
    .max(100, { message: "0–100." })
    .default(0),
});
export type FeatureFlagInput = z.infer<typeof featureFlagSchema>;

/** Editing an existing flag: the key is immutable, so it is not editable here. */
export const updateFeatureFlagSchema = featureFlagSchema.omit({ key: true });
export type UpdateFeatureFlagInput = z.infer<typeof updateFeatureFlagSchema>;

export const appSettingSchema = z.object({
  key: featureFlagKeySchema,
  /** Raw value — parsed as JSON in the action, falling back to a string. */
  value: z.string().max(10_000),
  description: z.string().trim().max(500).optional(),
});
export type AppSettingInput = z.infer<typeof appSettingSchema>;

export const contactStatusSchema = z.object({
  status: z.enum(CONTACT_STATUSES),
});
export type ContactStatusInput = z.infer<typeof contactStatusSchema>;

/** Admin reply to a contact message (sent to the submitter via Resend). */
export const contactReplySchema = z.object({
  body: z
    .string()
    .trim()
    .min(10, { message: "Write at least a short reply (10+ characters)." })
    .max(5000, { message: "Reply must be at most 5000 characters." }),
});
export type ContactReplyInput = z.infer<typeof contactReplySchema>;

// --- Display helpers ---------------------------------------------------------

export function platformRoleLabel(role: string): string {
  switch (role) {
    case "ADMIN":
      return "Admin";
    case "MODERATOR":
      return "Moderator";
    case "USER":
      return "User";
    default:
      return role;
  }
}

export function platformRoleBadgeVariant(role: string): BadgeVariant {
  switch (role) {
    case "ADMIN":
      return "brand";
    case "MODERATOR":
      return "info";
    default:
      return "secondary";
  }
}

export function userStatusLabel(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "Active";
    case "SUSPENDED":
      return "Suspended";
    case "BANNED":
      return "Banned";
    case "DELETED":
      return "Deleted";
    default:
      return status;
  }
}

export function userStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "ACTIVE":
      return "success";
    case "SUSPENDED":
      return "warning";
    case "BANNED":
      return "destructive";
    default:
      return "outline";
  }
}

/** Client-safe subscription status label (mirrors billing.subscriptionStatusLabel). */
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

export function subscriptionStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "ACTIVE":
    case "TRIALING":
      return "success";
    case "PAST_DUE":
    case "UNPAID":
      return "warning";
    case "CANCELED":
    case "INCOMPLETE_EXPIRED":
      return "destructive";
    default:
      return "secondary";
  }
}

export function planBadgeVariant(plan: string): BadgeVariant {
  switch (plan) {
    case "TEAM":
      return "brand";
    case "PRO":
      return "info";
    default:
      return "secondary";
  }
}

export function contactStatusLabel(status: string): string {
  switch (status) {
    case "NEW":
      return "New";
    case "READ":
      return "Read";
    case "RESPONDED":
      return "Responded";
    case "SPAM":
      return "Spam";
    case "CLOSED":
      return "Closed";
    default:
      return status;
  }
}

export function contactStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "NEW":
      return "brand";
    case "RESPONDED":
      return "success";
    case "SPAM":
      return "destructive";
    case "CLOSED":
      return "outline";
    default:
      return "secondary";
  }
}

export function reportStatusLabel(status: string): string {
  switch (status) {
    case "OPEN":
      return "Open";
    case "RESOLVED":
      return "Resolved";
    case "DISMISSED":
      return "Dismissed";
    default:
      return status;
  }
}

export function reportStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "OPEN":
      return "warning";
    case "RESOLVED":
      return "success";
    default:
      return "outline";
  }
}

export function reportReasonLabel(reason: string): string {
  switch (reason) {
    case "SPAM":
      return "Spam";
    case "ABUSE":
      return "Abuse";
    case "HARASSMENT":
      return "Harassment";
    case "ILLEGAL":
      return "Illegal";
    case "OTHER":
      return "Other";
    default:
      return reason;
  }
}

// --- Shared action result ----------------------------------------------------

/**
 * Discriminated result returned by the admin Server Actions. `fieldErrors` maps
 * a field name to messages (→ `form.setError`); `message` is a form-level notice
 * (→ `toast`).
 */
export type AdminActionResult =
  | { ok: true; message?: string }
  | { ok: false; message?: string; fieldErrors?: Record<string, string[]> };
