"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireModerator } from "@/lib/dal";
import { writeAuditLog } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { otherActiveAdminsExist } from "@/lib/admin";
import { PLATFORM_ROLE_RANK } from "@/lib/permissions";
import {
  hidePostSchema,
  moderationSuspendSchema,
  resolveReportSchema,
  warnUserSchema,
  type HidePostInput,
  type ModerationActionResult,
  type ModerationSuspendInput,
  type ResolveReportInput,
  type WarnUserInput,
} from "@/lib/validations/moderation";
import {
  NotificationType,
  PlatformRole,
  PostStatus,
  ReportStatus,
  UserStatus,
} from "@/generated/prisma/client";

/**
 * Moderation Server Actions (Phase 12).
 *
 * SECURITY CONTRACT — every action here:
 *   1. re-verifies MODERATOR-or-above via the DAL (`requireModerator()`), because
 *      the proxy does NOT protect Server Actions and a session cookie can POST
 *      here directly;
 *   2. re-validates its input with zod (never trusts the client);
 *   3. writes an `AuditLog` entry via `writeAuditLog()` after the mutation;
 *   4. guards the platform hierarchy — a moderator can never sanction a user of
 *      equal-or-higher platform role, never act on themselves, and never touch
 *      the last active admin (privilege-escalation / lockout guards).
 *
 * Content hide/unhide is allowed on ANY post (that is the moderator's job);
 * user sanctions (warn / suspend) are additionally hierarchy-gated.
 *
 * Actions return a discriminated `ModerationActionResult` (toast-friendly).
 */

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const flat = z.flattenError(error);
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(flat.fieldErrors)) {
    if (Array.isArray(value) && value.length > 0) out[key] = value as string[];
  }
  return out;
}

/** Revalidate every surface a moderation mutation can change. */
function revalidateModeration(): void {
  revalidatePath("/moderation");
  revalidatePath("/dashboard/posts");
  revalidatePath("/admin", "layout");
}

/**
 * Load the target of a USER sanction (warn / suspend) and run shared guards:
 * self, deleted, hierarchy (target strictly below the actor), and last-admin.
 */
async function loadSanctionTarget(
  actor: { id: string; role: PlatformRole },
  userId: string,
): Promise<
  | {
      ok: true;
      target: {
        id: string;
        role: PlatformRole;
        status: UserStatus;
        email: string;
        name: string | null;
      };
    }
  | { ok: false; result: ModerationActionResult }
> {
  if (typeof userId !== "string" || userId.length === 0) {
    return { ok: false, result: { ok: false, message: "Invalid user." } };
  }
  if (userId === actor.id) {
    return {
      ok: false,
      result: { ok: false, message: "You can't moderate your own account." },
    };
  }

  const target = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true, email: true, name: true },
  });
  if (!target) {
    return { ok: false, result: { ok: false, message: "User not found." } };
  }
  if (target.status === UserStatus.DELETED) {
    return {
      ok: false,
      result: { ok: false, message: "This account has been deleted." },
    };
  }
  // Hierarchy guard: only sanction users strictly below your platform role.
  if (PLATFORM_ROLE_RANK[target.role] >= PLATFORM_ROLE_RANK[actor.role]) {
    return {
      ok: false,
      result: {
        ok: false,
        message: "You can't sanction a user with equal or higher privileges.",
      },
    };
  }
  // Belt and suspenders: never sanction the last active admin.
  if (
    target.role === PlatformRole.ADMIN &&
    !(await otherActiveAdminsExist(target.id))
  ) {
    return {
      ok: false,
      result: { ok: false, message: "You can't sanction the last active admin." },
    };
  }
  return { ok: true, target };
}

// ---------------------------------------------------------------------------
// Content — hide / unhide
// ---------------------------------------------------------------------------

export async function hidePostAction(
  postId: string,
  input: HidePostInput = {},
): Promise<ModerationActionResult> {
  const moderator = await requireModerator();

  const parsed = hidePostSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  if (typeof postId !== "string" || postId.length === 0) {
    return { ok: false, message: "Invalid post." };
  }

  const post = await db.post.findUnique({
    where: { id: postId },
    select: { id: true, status: true, title: true, authorId: true },
  });
  if (!post) return { ok: false, message: "Post not found." };
  if (post.status === PostStatus.HIDDEN) {
    return { ok: false, message: "This content is already hidden." };
  }

  await db.post.update({
    where: { id: post.id },
    data: {
      status: PostStatus.HIDDEN,
      hiddenAt: new Date(),
      hiddenById: moderator.id,
    },
  });

  await writeAuditLog({
    action: "post.hide",
    actorId: moderator.id,
    targetType: "post",
    targetId: post.id,
    metadata: {
      title: post.title,
      authorId: post.authorId,
      reason: parsed.data.reason ?? null,
    },
  });

  revalidateModeration();
  return { ok: true, message: "Content hidden." };
}

export async function unhidePostAction(
  postId: string,
): Promise<ModerationActionResult> {
  const moderator = await requireModerator();

  if (typeof postId !== "string" || postId.length === 0) {
    return { ok: false, message: "Invalid post." };
  }

  const post = await db.post.findUnique({
    where: { id: postId },
    select: { id: true, status: true, title: true, authorId: true },
  });
  if (!post) return { ok: false, message: "Post not found." };
  if (post.status !== PostStatus.HIDDEN) {
    return { ok: false, message: "This content isn't hidden." };
  }

  await db.post.update({
    where: { id: post.id },
    // Restore to PUBLISHED (example content has no retained pre-hide state).
    data: {
      status: PostStatus.PUBLISHED,
      hiddenAt: null,
      hiddenById: null,
    },
  });

  await writeAuditLog({
    action: "post.unhide",
    actorId: moderator.id,
    targetType: "post",
    targetId: post.id,
    metadata: { title: post.title, authorId: post.authorId },
  });

  revalidateModeration();
  return { ok: true, message: "Content restored." };
}

// ---------------------------------------------------------------------------
// Users — warn
// ---------------------------------------------------------------------------

export async function warnUserAction(
  userId: string,
  input: WarnUserInput,
): Promise<ModerationActionResult> {
  const moderator = await requireModerator();

  const parsed = warnUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const loaded = await loadSanctionTarget(moderator, userId);
  if (!loaded.ok) return loaded.result;
  const { target } = loaded;

  // Deliver the warning through the notifications service (Phase 15). Moderation
  // notices are always shown in-app (mandatory) and fan out to email when the
  // user hasn't opted out of moderation emails.
  await createNotification({
    userId: target.id,
    type: NotificationType.MODERATION_ACTION,
    title: "A moderator has issued a warning",
    body: parsed.data.message,
    url: "/contact",
    email: { ctaLabel: "Contact support" },
  });

  await writeAuditLog({
    action: "user.warn",
    actorId: moderator.id,
    targetType: "user",
    targetId: target.id,
    metadata: { email: target.email, message: parsed.data.message },
  });

  revalidateModeration();
  return { ok: true, message: "Warning sent." };
}

// ---------------------------------------------------------------------------
// Users — suspend (reuses the Phase 8 forced-signout mechanism)
// ---------------------------------------------------------------------------

export async function suspendUserAction(
  userId: string,
  input: ModerationSuspendInput,
): Promise<ModerationActionResult> {
  const moderator = await requireModerator();

  const parsed = moderationSuspendSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const loaded = await loadSanctionTarget(moderator, userId);
  if (!loaded.ok) return loaded.result;
  const { target } = loaded;

  const suspendedUntil = parsed.data.durationDays
    ? new Date(Date.now() + parsed.data.durationDays * 24 * 60 * 60 * 1000)
    : null;

  await db.user.update({
    where: { id: target.id },
    data: {
      status: UserStatus.SUSPENDED,
      suspendedUntil,
      bannedAt: null,
      // Force a re-auth everywhere (Phase 8 token-version mechanism) so the
      // suspension takes effect on the user's next request, not next sign-in.
      sessionsInvalidatedAt: new Date(),
    },
  });

  // Let the user know why + how to appeal (mandatory in-app; email if opted-in).
  await createNotification({
    userId: target.id,
    type: NotificationType.MODERATION_ACTION,
    title: suspendedUntil
      ? "Your account has been suspended"
      : "Your account has been suspended indefinitely",
    body:
      parsed.data.reason ??
      "Your account has been restricted by our moderation team.",
    url: "/contact",
    email: { ctaLabel: "Contact support" },
  });

  await writeAuditLog({
    action: "user.suspend",
    actorId: moderator.id,
    targetType: "user",
    targetId: target.id,
    metadata: {
      email: target.email,
      until: suspendedUntil?.toISOString() ?? null,
      reason: parsed.data.reason ?? null,
      via: "moderation",
    },
  });

  revalidateModeration();
  return {
    ok: true,
    message: suspendedUntil
      ? `Suspended until ${suspendedUntil.toLocaleDateString()}.`
      : "Suspended indefinitely.",
  };
}

// ---------------------------------------------------------------------------
// Reports — resolve / dismiss
// ---------------------------------------------------------------------------

async function closeReport(
  moderatorId: string,
  reportId: string,
  nextStatus: ReportStatus,
  input: ResolveReportInput,
): Promise<ModerationActionResult> {
  const parsed = resolveReportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  if (typeof reportId !== "string" || reportId.length === 0) {
    return { ok: false, message: "Invalid report." };
  }

  const report = await db.report.findUnique({
    where: { id: reportId },
    select: { id: true, status: true, postId: true, reporterId: true },
  });
  if (!report) return { ok: false, message: "Report not found." };
  if (report.status !== ReportStatus.OPEN) {
    return { ok: false, message: "This report is already closed." };
  }

  await db.report.update({
    where: { id: report.id },
    data: {
      status: nextStatus,
      resolvedById: moderatorId,
      resolvedAt: new Date(),
      resolutionNote: parsed.data.note?.trim() ? parsed.data.note.trim() : null,
    },
  });

  await writeAuditLog({
    action: nextStatus === ReportStatus.RESOLVED ? "report.resolve" : "report.dismiss",
    actorId: moderatorId,
    targetType: "report",
    targetId: report.id,
    metadata: {
      postId: report.postId,
      note: parsed.data.note ?? null,
    },
  });

  // Close the loop with the reporter when we act on their report (in-app only —
  // respects the user's in-app preference; dismissals stay silent).
  if (nextStatus === ReportStatus.RESOLVED) {
    await createNotification({
      userId: report.reporterId,
      type: NotificationType.REPORT_UPDATE,
      title: "Your report was reviewed",
      body: "Thanks for flagging this. A moderator reviewed your report and took action.",
      url: "/dashboard",
    });
  }

  revalidateModeration();
  return {
    ok: true,
    message:
      nextStatus === ReportStatus.RESOLVED
        ? "Report resolved."
        : "Report dismissed.",
  };
}

export async function resolveReportAction(
  reportId: string,
  input: ResolveReportInput = {},
): Promise<ModerationActionResult> {
  const moderator = await requireModerator();
  return closeReport(moderator.id, reportId, ReportStatus.RESOLVED, input);
}

export async function dismissReportAction(
  reportId: string,
  input: ResolveReportInput = {},
): Promise<ModerationActionResult> {
  const moderator = await requireModerator();
  return closeReport(moderator.id, reportId, ReportStatus.DISMISSED, input);
}
