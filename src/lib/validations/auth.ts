import { z } from "zod";

/**
 * Shared zod schemas for every authentication flow. Used by both the Credentials
 * provider's `authorize()` and the Server Actions so validation is identical on
 * every entry point (defense in depth — never trust the client form).
 */

// Password policy: min 8 chars, at least one letter and one number. Kept
// deliberately pragmatic (not overly strict) to avoid locking out real users,
// while still rejecting trivially weak passwords.
export const passwordSchema = z
  .string()
  .min(8, { message: "Password must be at least 8 characters long." })
  .max(72, { message: "Password must be at most 72 characters." }) // bcrypt truncates at 72 bytes
  .regex(/[a-zA-Z]/, { message: "Password must contain at least one letter." })
  .regex(/[0-9]/, { message: "Password must contain at least one number." });

export const emailSchema = z
  .string()
  .trim()
  .min(1, { message: "Email is required." })
  .max(254)
  .email({ message: "Please enter a valid email address." })
  .toLowerCase();

export const nameSchema = z
  .string()
  .trim()
  .min(1, { message: "Please enter your name." })
  .max(100, { message: "Name must be at most 100 characters." });

export const signUpSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

// Sign-in intentionally does NOT enforce the password policy (an existing user
// may predate a policy change); it only requires a non-empty password.
export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { message: "Password is required." }),
});

export const requestPasswordResetSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, { message: "Missing reset token." }),
  password: passwordSchema,
});

export const resendVerificationSchema = z.object({
  email: emailSchema,
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/**
 * Sanitize a post-authentication redirect target. Only same-origin relative
 * paths are allowed (must begin with a single `/`), which blocks open-redirects
 * to `//evil.com` or protocol-relative URLs. Anything else falls back to
 * `/dashboard`. Used so the proxy/DAL-generated `?callbackUrl=` actually returns
 * the user to where they were headed (e.g. an organization invitation).
 */
export function sanitizeCallbackUrl(
  value: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\")
  ) {
    return value;
  }
  return fallback;
}

/**
 * Shared return shape for auth Server Actions driven by `useActionState`.
 * `errors` maps field name -> messages; `message` is a form-level notice.
 */
export type AuthActionState =
  | {
      ok?: boolean;
      message?: string;
      errors?: Record<string, string[] | undefined>;
    }
  | undefined;
