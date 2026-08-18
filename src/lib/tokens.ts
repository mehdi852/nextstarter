import "server-only";

import { randomBytes } from "node:crypto";

import { db } from "@/lib/db";

/**
 * Token helpers for the email-verification and password-reset flows.
 *
 * - Email verification reuses the Auth.js `VerificationToken` model
 *   (identifier = email, composite-unique [identifier, token]).
 * - Password reset uses the dedicated `PasswordResetToken` model
 *   (userId, unique token, expiresAt, usedAt).
 *
 * Tokens are 32 bytes of CSPRNG entropy (hex-encoded). They are single-use:
 * verification rows are deleted on consumption; reset rows are marked `usedAt`.
 */

const HOUR = 60 * 60 * 1000;
export const VERIFICATION_TOKEN_TTL_MS = 24 * HOUR; // 24h
export const PASSWORD_RESET_TOKEN_TTL_MS = 1 * HOUR; // 1h
export const INVITATION_TOKEN_TTL_MS = 7 * 24 * HOUR; // 7 days

function generateToken(): string {
  return randomBytes(32).toString("hex");
}

/**
 * A fresh high-entropy, single-use token for an organization invitation. The
 * Invitation row itself (org/email/role/status/expiry) is created by the org
 * Server Action; this just mints the bearer token, matching the CSPRNG pattern
 * used by the verification/reset flows above.
 */
export function generateInvitationToken(): string {
  return generateToken();
}

// --- Email verification ------------------------------------------------------

/**
 * Issue a fresh email-verification token for `email`, invalidating any prior
 * outstanding tokens for that address first.
 */
export async function createVerificationToken(email: string): Promise<string> {
  const identifier = email.toLowerCase();
  const token = generateToken();
  const expires = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);

  await db.verificationToken.deleteMany({ where: { identifier } });
  await db.verificationToken.create({ data: { identifier, token, expires } });

  return token;
}

type VerificationResult =
  | { ok: true; email: string }
  | { ok: false; reason: "invalid" | "expired" };

/**
 * Consume an email-verification token. On success the token row is deleted and
 * the caller should mark the user's `emailVerified`.
 */
export async function consumeVerificationToken(
  token: string,
): Promise<VerificationResult> {
  const record = await db.verificationToken.findFirst({ where: { token } });
  if (!record) return { ok: false, reason: "invalid" };

  // Always remove the row (single-use), even if expired.
  await db.verificationToken.deleteMany({
    where: { identifier: record.identifier, token: record.token },
  });

  if (record.expires.getTime() < Date.now()) {
    return { ok: false, reason: "expired" };
  }
  return { ok: true, email: record.identifier };
}

// --- Password reset ----------------------------------------------------------

/**
 * Issue a password-reset token for a user id, invalidating any prior unused
 * tokens for that user first.
 */
export async function createPasswordResetToken(userId: string): Promise<string> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS);

  await db.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });
  await db.passwordResetToken.create({ data: { userId, token, expiresAt } });

  return token;
}

type ResetResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "invalid" | "expired" | "used" };

/**
 * Validate and consume a password-reset token. Marks the row `usedAt` on
 * success so it cannot be replayed.
 */
export async function consumePasswordResetToken(
  token: string,
): Promise<ResetResult> {
  const record = await db.passwordResetToken.findUnique({ where: { token } });
  if (!record) return { ok: false, reason: "invalid" };
  if (record.usedAt) return { ok: false, reason: "used" };
  if (record.expiresAt.getTime() < Date.now()) {
    return { ok: false, reason: "expired" };
  }

  await db.passwordResetToken.update({
    where: { token },
    data: { usedAt: new Date() },
  });

  return { ok: true, userId: record.userId };
}
