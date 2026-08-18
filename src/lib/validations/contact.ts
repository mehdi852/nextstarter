import { z } from "zod";

/**
 * Client-safe zod schemas + result type for the public Contact form (Phase 13).
 *
 * Pure module (no DB, no `server-only`) so the Client Component form can import
 * the schema for its react-hook-form resolver, and the Server Action re-validates
 * the exact same shape (defense in depth — the action never trusts the client).
 */

export const CONTACT_NAME_MAX = 100;
export const CONTACT_EMAIL_MAX = 254;
export const CONTACT_SUBJECT_MAX = 150;
export const CONTACT_MESSAGE_MIN = 20;
export const CONTACT_MESSAGE_MAX = 5000;

/** The visible, user-facing fields (bound to react-hook-form). */
export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Please enter your name." })
    .max(CONTACT_NAME_MAX, { message: `Name must be at most ${CONTACT_NAME_MAX} characters.` }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Email is required." })
    .max(CONTACT_EMAIL_MAX)
    .email({ message: "Please enter a valid email address." })
    .toLowerCase(),
  subject: z
    .string()
    .trim()
    .min(3, { message: "Please add a short subject." })
    .max(CONTACT_SUBJECT_MAX, { message: `Subject must be at most ${CONTACT_SUBJECT_MAX} characters.` }),
  message: z
    .string()
    .trim()
    .min(CONTACT_MESSAGE_MIN, { message: `Please write at least ${CONTACT_MESSAGE_MIN} characters.` })
    .max(CONTACT_MESSAGE_MAX, { message: `Message must be at most ${CONTACT_MESSAGE_MAX} characters.` }),
});

export type ContactFormInput = z.infer<typeof contactFormSchema>;

/**
 * The full payload the Server Action receives, including the honeypot. `company`
 * is a decoy field hidden from real users; any value means a bot filled it, and
 * the action silently accepts-then-drops the submission. It is kept OUT of
 * `contactFormSchema` so it never appears in the form's validation surface.
 */
export const contactSubmissionSchema = contactFormSchema.extend({
  company: z.string().max(200).optional(),
});

export type ContactSubmissionInput = z.infer<typeof contactSubmissionSchema>;

/**
 * Discriminated result for the contact Server Action. `fieldErrors` maps to
 * `form.setError`; `message` is a form-level notice (→ toast); `throttled`
 * distinguishes a rate-limit rejection so the UI can phrase it kindly.
 */
export type ContactActionResult =
  | { ok: true; message?: string }
  | {
      ok: false;
      message?: string;
      throttled?: boolean;
      fieldErrors?: Partial<Record<keyof ContactFormInput, string[]>>;
    };
