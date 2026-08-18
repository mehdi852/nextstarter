import { z } from "zod";

import { emailSchema, nameSchema, passwordSchema } from "./auth";

/**
 * Shared zod schemas for the account / dashboard Server Actions (Phase 8).
 *
 * Used on BOTH sides: react-hook-form's `zodResolver` on the client (instant
 * field validation) and re-validated inside every Server Action (defense in
 * depth — never trust the client form).
 */

// --- Profile -----------------------------------------------------------------

export const updateProfileSchema = z.object({
  name: nameSchema,
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

// --- Avatar upload -----------------------------------------------------------

/** Avatars are small raster images. SVG is intentionally excluded (script risk). */
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const AVATAR_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export const avatarUploadSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  contentType: z
    .string()
    .refine((t) => (AVATAR_MIME_TYPES as readonly string[]).includes(t), {
      message: "Unsupported image type. Use PNG, JPEG, WEBP, or GIF.",
    }),
  size: z
    .number()
    .int()
    .positive()
    .max(AVATAR_MAX_BYTES, { message: "Image must be 5 MB or smaller." }),
});
export type AvatarUploadInput = z.infer<typeof avatarUploadSchema>;

// --- Change email ------------------------------------------------------------

export const changeEmailSchema = z.object({
  email: emailSchema,
  // Required only for credentials accounts; enforced server-side where relevant.
  currentPassword: z.string().optional(),
});
export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;

// --- Change / set password ---------------------------------------------------

export const changePasswordSchema = z
  .object({
    // Omitted for OAuth-only accounts setting a password for the first time.
    currentPassword: z.string().optional(),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, { message: "Please confirm your new password." }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// --- Notification preferences ------------------------------------------------

export const notificationPreferencesSchema = z.object({
  emailEnabled: z.boolean(),
  inAppEnabled: z.boolean(),
  emailProduct: z.boolean(),
  emailSecurity: z.boolean(),
  emailBilling: z.boolean(),
  emailOrganization: z.boolean(),
  emailModeration: z.boolean(),
  emailMarketing: z.boolean(),
});
export type NotificationPreferencesInput = z.infer<
  typeof notificationPreferencesSchema
>;

// --- Delete account ----------------------------------------------------------

export const CONFIRM_DELETE_PHRASE = "DELETE";

export const deleteAccountSchema = z.object({
  // Explicit `: boolean` return so the predicate isn't inferred as a type guard
  // (which would narrow the field's output type to the literal "DELETE").
  confirmation: z
    .string()
    .refine((value: string): boolean => value === CONFIRM_DELETE_PHRASE, {
      message: `Type ${CONFIRM_DELETE_PHRASE} to confirm.`,
    }),
  // Required for credentials accounts (re-authentication for a destructive op).
  password: z.string().optional(),
});
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

// --- Shared action result ----------------------------------------------------

/**
 * Discriminated result returned by the RHF-driven account Server Actions.
 * `fieldErrors` maps a field name to messages (mapped to `form.setError`);
 * `message` is a form-level notice (surfaced via `toast`/`Alert`).
 */
export type ActionResult =
  | { ok: true; message?: string; refreshAuth?: boolean }
  | { ok: false; message?: string; fieldErrors?: Record<string, string[]> };
