import { z } from "zod";

import {
  REPORT_STATUSES,
  reportReasonLabel,
  reportStatusBadgeVariant,
  reportStatusLabel,
  type ReportStatusValue,
} from "@/lib/validations/admin";

/**
 * Shared, client-safe zod schemas + display helpers for the Moderation system
 * (Phase 12). Imported on BOTH sides: the user-facing "report" dialog and the
 * moderator action controls (client) AND re-validated inside every moderation
 * Server Action (defense in depth — the proxy does not protect Server Actions,
 * so each one re-checks `requireModerator()` and re-parses its input).
 *
 * This module is pure (no DB, no `server-only`, no Prisma client import). The
 * report-status label/badge helpers already exist in `validations/admin`; they
 * are re-exported here so moderation UI has a single import surface.
 */

// Re-export the report-status helpers (single source of truth in admin).
export {
  REPORT_STATUSES,
  reportReasonLabel,
  reportStatusBadgeVariant,
  reportStatusLabel,
};
export type { ReportStatusValue };

// --- Enum value mirrors (match prisma/schema.prisma ReportReason) ------------

export const REPORT_REASONS = [
  "SPAM",
  "ABUSE",
  "HARASSMENT",
  "ILLEGAL",
  "OTHER",
] as const;
export type ReportReasonValue = (typeof REPORT_REASONS)[number];

/** `{ value, label }` list for rendering the reason picker. */
export const REPORT_REASON_OPTIONS: ReadonlyArray<{
  value: ReportReasonValue;
  label: string;
  hint: string;
}> = [
  { value: "SPAM", label: "Spam", hint: "Unsolicited or repetitive promotion." },
  { value: "ABUSE", label: "Abuse", hint: "Abusive, hateful, or violent content." },
  {
    value: "HARASSMENT",
    label: "Harassment",
    hint: "Targeted harassment or bullying.",
  },
  { value: "ILLEGAL", label: "Illegal", hint: "Illegal or infringing material." },
  { value: "OTHER", label: "Something else", hint: "Anything not covered above." },
];

// --- User-facing: report content ---------------------------------------------

export const reportContentSchema = z.object({
  reason: z.enum(REPORT_REASONS),
  details: z
    .string()
    .trim()
    .max(1000, { message: "Keep details under 1000 characters." })
    .optional(),
});
export type ReportContentInput = z.infer<typeof reportContentSchema>;

// --- Moderator: hide / unhide content ----------------------------------------

export const hidePostSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type HidePostInput = z.infer<typeof hidePostSchema>;

// --- Moderator: warn a user --------------------------------------------------

export const warnUserSchema = z.object({
  message: z
    .string()
    .trim()
    .min(3, { message: "Write a short warning message." })
    .max(1000, { message: "Keep the warning under 1000 characters." }),
});
export type WarnUserInput = z.infer<typeof warnUserSchema>;

// --- Moderator: suspend a user (mirrors the admin suspend contract) ----------

export const moderationSuspendSchema = z.object({
  /** Suspension length in days. Omitted = indefinite (until lifted). */
  durationDays: z.coerce
    .number()
    .int()
    .min(1, { message: "At least 1 day." })
    .max(3650, { message: "At most 3650 days." })
    .optional(),
  reason: z.string().trim().max(500).optional(),
});
export type ModerationSuspendInput = z.infer<typeof moderationSuspendSchema>;

// --- Moderator: resolve / dismiss a report -----------------------------------

export const resolveReportSchema = z.object({
  note: z
    .string()
    .trim()
    .max(1000, { message: "Keep the note under 1000 characters." })
    .optional(),
});
export type ResolveReportInput = z.infer<typeof resolveReportSchema>;

/** Which of the two terminal states to move a report into. */
export const REPORT_RESOLUTIONS = ["RESOLVED", "DISMISSED"] as const;
export type ReportResolution = (typeof REPORT_RESOLUTIONS)[number];

// --- Shared action result ----------------------------------------------------

/**
 * Discriminated result returned by moderation Server Actions. `fieldErrors` maps
 * a field name to messages (→ inline field error); `message` is a form-level
 * notice (→ `toast`).
 */
export type ModerationActionResult =
  | { ok: true; message?: string }
  | { ok: false; message?: string; fieldErrors?: Record<string, string[]> };
