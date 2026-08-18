"use server";

import { z } from "zod";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import {
  requestPasswordResetSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  sanitizeCallbackUrl,
  signInSchema,
  signUpSchema,
  type AuthActionState,
} from "@/lib/validations/auth";
import {
  createPasswordResetToken,
  createVerificationToken,
  consumePasswordResetToken,
} from "@/lib/tokens";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/lib/mail";
import { rateLimit, type RateLimitResult } from "@/lib/rate-limit";

const BCRYPT_ROUNDS = 12;
const DEFAULT_REDIRECT = "/dashboard";

/** Friendly, non-revealing throttle message with an approximate wait time. */
function throttleMessage(result: RateLimitResult): string {
  const minutes = Math.max(1, Math.ceil(result.retryAfterMs / 60_000));
  return `Too many attempts. Please wait about ${minutes} minute${
    minutes === 1 ? "" : "s"
  } and try again.`;
}

function appUrl(path: string): string {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return `${base}${path}`;
}

/**
 * Register a new email/password account, send a verification email, then sign
 * the user in and redirect to the dashboard. Email verification is enforced
 * later where it matters (banner + gated actions); we don't block the session.
 */
export async function signUpAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const { name, email, password } = parsed.data;
  const callbackUrl = sanitizeCallbackUrl(
    formData.get("callbackUrl") as string | null,
    DEFAULT_REDIRECT,
  );

  // Throttle account creation per client IP (mass-signup / abuse protection).
  const limit = await rateLimit({ name: "auth:signup", limit: 5, windowMs: 15 * 60_000 });
  if (!limit.ok) return { message: throttleMessage(limit) };

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    // Generic, but points at the email field so the form can highlight it.
    return { errors: { email: ["An account with this email already exists."] } };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await db.user.create({ data: { name, email, passwordHash } });

  // Fire off the verification email (logged to console in dev).
  const token = await createVerificationToken(email);
  await sendVerificationEmail(email, appUrl(`/verify-email?token=${token}`));

  // Auto sign-in. On success this throws NEXT_REDIRECT (must propagate).
  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: callbackUrl,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      // Extremely unlikely right after creation; fall back to the sign-in page.
      return {
        ok: true,
        message: "Account created. Please sign in to continue.",
      };
    }
    throw error;
  }
  return undefined;
}

/** Email/password sign-in. */
export async function signInAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }
  const callbackUrl = sanitizeCallbackUrl(
    formData.get("callbackUrl") as string | null,
    DEFAULT_REDIRECT,
  );

  // Throttle sign-in attempts per client IP (credential brute-force protection).
  const limit = await rateLimit({ name: "auth:signin", limit: 10, windowMs: 5 * 60_000 });
  if (!limit.ok) return { message: throttleMessage(limit) };

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: callbackUrl,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      // Deliberately generic — don't reveal which field was wrong.
      return { message: "Invalid email or password." };
    }
    throw error;
  }
  return undefined;
}

/** Start the Google OAuth flow (used by a <form action={...}> button). */
export async function googleSignInAction(): Promise<void> {
  await signIn("google", { redirectTo: DEFAULT_REDIRECT });
}

/** Sign out and return to the marketing home. */
export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}

/**
 * Request a password-reset link. Always reports success (never reveals whether
 * an account exists for the given email).
 */
export async function requestPasswordResetAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = requestPasswordResetSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  // Throttle reset requests per IP (email flooding / enumeration probing).
  const limit = await rateLimit({ name: "auth:forgot", limit: 4, windowMs: 15 * 60_000 });
  if (!limit.ok) return { message: throttleMessage(limit) };

  const { email } = parsed.data;
  const user = await db.user.findUnique({ where: { email } });
  if (user) {
    const token = await createPasswordResetToken(user.id);
    await sendPasswordResetEmail(email, appUrl(`/reset-password?token=${token}`));
  }

  return {
    ok: true,
    message:
      "If an account exists for that email, we've sent a link to reset your password.",
  };
}

/** Complete a password reset using a token from the emailed link. */
export async function resetPasswordAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await consumePasswordResetToken(parsed.data.token);
  if (!result.ok) {
    return {
      message:
        "This password reset link is invalid or has expired. Please request a new one.",
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);
  await db.user.update({
    where: { id: result.userId },
    data: { passwordHash },
  });

  // Success — send them to sign in with the new password.
  redirect("/sign-in?reset=1");
}

/** Re-send an email-verification link (from the verify-email page). */
export async function resendVerificationAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = resendVerificationSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  // Throttle verification resends per IP (email flooding protection).
  const limit = await rateLimit({ name: "auth:resend", limit: 4, windowMs: 15 * 60_000 });
  if (!limit.ok) return { message: throttleMessage(limit) };

  const { email } = parsed.data;
  const user = await db.user.findUnique({ where: { email } });
  if (user && !user.emailVerified) {
    const token = await createVerificationToken(email);
    await sendVerificationEmail(email, appUrl(`/verify-email?token=${token}`));
  }

  return {
    ok: true,
    message:
      "If your email still needs verification, a new link is on its way.",
  };
}
