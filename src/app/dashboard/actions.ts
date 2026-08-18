"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

import { signOut } from "@/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { requireOwnership, requireUser } from "@/lib/dal";
import { createVerificationToken } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/mail";
import { cancelSubscriptionsForUser } from "@/lib/billing";
import {
  avatarObjectPath,
  createUploadUrl,
  deleteObjects,
  getPublicUrl,
  STORAGE_BUCKETS,
} from "@/lib/storage";
import {
  avatarUploadSchema,
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  notificationPreferencesSchema,
  updateProfileSchema,
  type ActionResult,
  type AvatarUploadInput,
  type ChangeEmailInput,
  type ChangePasswordInput,
  type DeleteAccountInput,
  type NotificationPreferencesInput,
  type UpdateProfileInput,
} from "@/lib/validations/account";
import { UserStatus } from "@/generated/prisma/client";

/**
 * Account / dashboard Server Actions (Phase 8).
 *
 * EVERY action re-authenticates through the DAL (`requireUser()`), re-validates
 * its input with zod, and (for destructive/ownership-scoped work) re-checks
 * ownership — the proxy does NOT protect Server Actions, and a valid session
 * cookie can POST here directly. Actions are RHF-driven and return a
 * discriminated `ActionResult`; `signOut`/redirect flows throw instead.
 */

const BCRYPT_ROUNDS = 12;

function appUrl(path: string): string {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return `${base}${path}`;
}

/** Flatten a zod error into `ActionResult.fieldErrors`. */
function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const flat = z.flattenError(error);
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(flat.fieldErrors)) {
    if (Array.isArray(value) && value.length > 0) out[key] = value as string[];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Profile — display name
// ---------------------------------------------------------------------------

export async function updateProfileAction(
  input: UpdateProfileInput,
): Promise<ActionResult> {
  const user = await requireUser();

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  await db.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name },
  });

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Profile updated." };
}

// ---------------------------------------------------------------------------
// Avatar — Supabase Storage (direct signed upload)
// ---------------------------------------------------------------------------

type UploadUrlResult =
  | { ok: true; signedUrl: string; path: string; publicUrl: string }
  | { ok: false; error: string };

/**
 * Mint a short-lived signed upload URL so the client can PUT the file bytes
 * straight to Supabase Storage (bytes never pass through the Next server, so
 * there is no Server-Action body-size concern). The object key is namespaced to
 * the user id — the browser cannot target another user's avatar.
 */
export async function createAvatarUploadUrlAction(
  input: AvatarUploadInput,
): Promise<UploadUrlResult> {
  const user = await requireUser();

  const parsed = avatarUploadSchema.safeParse(input);
  if (!parsed.success) {
    const flat = z.flattenError(parsed.error);
    const message =
      Object.values(flat.fieldErrors).flat()[0] ??
      flat.formErrors[0] ??
      "Invalid file.";
    return { ok: false, error: message };
  }

  const path = avatarObjectPath(user.id, parsed.data.filename);
  try {
    const target = await createUploadUrl(STORAGE_BUCKETS.avatars, path, {
      upsert: true,
    });
    const publicUrl = getPublicUrl(STORAGE_BUCKETS.avatars, path);
    return { ok: true, signedUrl: target.signedUrl, path: target.path, publicUrl };
  } catch (error) {
    console.error("[avatar] failed to create signed upload URL:", error);
    return {
      ok: false,
      error:
        "Avatar uploads aren't available yet — Supabase Storage keys are not configured.",
    };
  }
}

/** Persist an uploaded avatar object as the user's `image` (cache-busted). */
export async function setAvatarAction(path: string): Promise<ActionResult> {
  const user = await requireUser();

  // IDOR guard: the object must live under this user's namespace.
  if (typeof path !== "string" || !path.startsWith(`${user.id}/`)) {
    return { ok: false, message: "Invalid upload path." };
  }

  let publicUrl: string;
  try {
    publicUrl = getPublicUrl(STORAGE_BUCKETS.avatars, path);
  } catch {
    return { ok: false, message: "Avatar uploads aren't available yet." };
  }

  // The object key is stable, so bust caches with a version query param.
  const versioned = `${publicUrl}?v=${Date.now()}`;
  await db.user.update({ where: { id: user.id }, data: { image: versioned } });

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Avatar updated." };
}

/** Clear the user's avatar and best-effort delete any stored objects. */
export async function removeAvatarAction(): Promise<ActionResult> {
  const user = await requireUser();

  await db.user.update({ where: { id: user.id }, data: { image: null } });

  // Best-effort cleanup of stored variants (no-op / ignored if Storage is
  // unconfigured or the current image was an external OAuth URL).
  try {
    const paths = ["png", "jpg", "jpeg", "webp", "gif"].map(
      (ext) => `${user.id}/avatar.${ext}`,
    );
    await deleteObjects(STORAGE_BUCKETS.avatars, paths);
  } catch {
    /* ignore */
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Avatar removed." };
}

// ---------------------------------------------------------------------------
// Account — change email (with re-verification)
// ---------------------------------------------------------------------------

export async function changeEmailAction(
  input: ChangeEmailInput,
): Promise<ActionResult> {
  const user = await requireUser();

  const parsed = changeEmailSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const { email, currentPassword } = parsed.data;

  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { email: true, passwordHash: true },
  });
  if (!dbUser) return { ok: false, message: "Account not found." };

  if (email === dbUser.email) {
    return {
      ok: false,
      fieldErrors: { email: ["This is already your email address."] },
    };
  }

  // Re-authenticate credentials accounts before changing the login identifier.
  if (dbUser.passwordHash) {
    if (!currentPassword) {
      return {
        ok: false,
        fieldErrors: { currentPassword: ["Enter your current password."] },
      };
    }
    const valid = await bcrypt.compare(currentPassword, dbUser.passwordHash);
    if (!valid) {
      return {
        ok: false,
        fieldErrors: { currentPassword: ["Incorrect password."] },
      };
    }
  }

  const taken = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (taken && taken.id !== user.id) {
    return { ok: false, fieldErrors: { email: ["That email is already in use."] } };
  }

  await db.user.update({
    where: { id: user.id },
    data: { email, emailVerified: null },
  });

  // Issue + send a fresh verification link for the new address.
  const token = await createVerificationToken(email);
  await sendVerificationEmail(email, appUrl(`/verify-email?token=${token}`));

  revalidatePath("/dashboard", "layout");
  return {
    ok: true,
    message: "Email updated. Check your inbox to verify the new address.",
  };
}

// ---------------------------------------------------------------------------
// Account — change / set password
// ---------------------------------------------------------------------------

export async function changePasswordAction(
  input: ChangePasswordInput,
): Promise<ActionResult> {
  const user = await requireUser();

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const { currentPassword, newPassword } = parsed.data;

  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!dbUser) return { ok: false, message: "Account not found." };

  const hadPassword = Boolean(dbUser.passwordHash);
  if (dbUser.passwordHash) {
    if (!currentPassword) {
      return {
        ok: false,
        fieldErrors: { currentPassword: ["Enter your current password."] },
      };
    }
    const valid = await bcrypt.compare(currentPassword, dbUser.passwordHash);
    if (!valid) {
      return {
        ok: false,
        fieldErrors: { currentPassword: ["Incorrect password."] },
      };
    }
    const reused = await bcrypt.compare(newPassword, dbUser.passwordHash);
    if (reused) {
      return {
        ok: false,
        fieldErrors: {
          newPassword: ["Choose a password different from your current one."],
        },
      };
    }
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  // Invalidate every other session (token-version bump). The current device
  // re-stamps its token via `update({ refreshAuthAt })` (see `refreshAuth`).
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash, sessionsInvalidatedAt: new Date() },
  });

  revalidatePath("/dashboard", "layout");
  return {
    ok: true,
    refreshAuth: true,
    message: hadPassword
      ? "Password changed. Other devices have been signed out."
      : "Password set.",
  };
}

// ---------------------------------------------------------------------------
// Security — sign out of all devices
// ---------------------------------------------------------------------------

/**
 * "Sign out everywhere": bump the session-invalidation cutoff so every existing
 * JWT (on every device, including this one) is rejected by the DAL, then sign
 * this device out. Other devices are logged out on their next request.
 */
export async function signOutEverywhereAction(): Promise<void> {
  const user = await requireUser();
  await db.user.update({
    where: { id: user.id },
    data: { sessionsInvalidatedAt: new Date() },
  });
  await signOut({ redirectTo: "/sign-in?signedOut=all" });
}

// ---------------------------------------------------------------------------
// Notifications — channel + category preferences
// ---------------------------------------------------------------------------

export async function updateNotificationPreferencesAction(
  input: NotificationPreferencesInput,
): Promise<ActionResult> {
  const user = await requireUser();

  const parsed = notificationPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid preferences." };
  }
  const data = parsed.data;

  await db.notificationPreference.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: { ...data },
  });

  revalidatePath("/dashboard/settings/notifications");
  return { ok: true, message: "Notification preferences saved." };
}

// ---------------------------------------------------------------------------
// Danger zone — delete account
// ---------------------------------------------------------------------------

/**
 * Soft-delete the account: cancel Stripe subscriptions (Phase 10 seam), remove
 * owned/linked data, scrub PII, mark the user DELETED (kept for the audit
 * trail), then sign out. The tombstone frees the email address for re-signup.
 */
export async function deleteAccountAction(
  input: DeleteAccountInput,
): Promise<ActionResult> {
  const user = await requireUser();
  await requireOwnership(user.id); // self-only; documents the ownership boundary

  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!dbUser) return { ok: false, message: "Account not found." };

  // Re-authenticate credentials accounts for this destructive operation.
  if (dbUser.passwordHash) {
    if (!parsed.data.password) {
      return {
        ok: false,
        fieldErrors: { password: ["Enter your password to confirm."] },
      };
    }
    const valid = await bcrypt.compare(parsed.data.password, dbUser.passwordHash);
    if (!valid) {
      return { ok: false, fieldErrors: { password: ["Incorrect password."] } };
    }
  }

  // SEAM (Phase 10 — Stripe): cancel subscriptions at the provider first.
  await cancelSubscriptionsForUser(user.id);

  const now = new Date();
  const tombstoneEmail = `deleted+${user.id}@deleted.invalid`;

  await db.auditLog.create({
    data: {
      action: "user.delete.self",
      actorId: user.id,
      targetType: "user",
      targetId: user.id,
    },
  });

  await db.$transaction([
    db.subscription.deleteMany({ where: { userId: user.id } }),
    db.session.deleteMany({ where: { userId: user.id } }),
    db.account.deleteMany({ where: { userId: user.id } }),
    db.membership.deleteMany({ where: { userId: user.id } }),
    db.notification.deleteMany({ where: { userId: user.id } }),
    db.notificationPreference.deleteMany({ where: { userId: user.id } }),
    db.apiKey.deleteMany({ where: { userId: user.id } }),
    db.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    db.user.update({
      where: { id: user.id },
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

  await signOut({ redirectTo: "/?deleted=1" });
  return { ok: true }; // unreachable: signOut redirects
}
