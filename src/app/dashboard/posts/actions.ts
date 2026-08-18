"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { getOrgMembership, requireOrgPermission, requireUser } from "@/lib/dal";
import { getActiveOrganization } from "@/lib/organizations";
import { canInOrg, isActiveStatus } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";
import { hasOpenReport } from "@/lib/moderation";
import {
  createPostSchema,
  type CreatePostInput,
  type OrgActionResult,
} from "@/lib/validations/organization";
import {
  reportContentSchema,
  type ReportContentInput,
} from "@/lib/validations/moderation";
import { PostStatus } from "@/generated/prisma/client";

/**
 * Example-content (Post) Server Actions (Phase 9). Demonstrates active-org
 * scoping: a post is attached to the caller's ACTIVE organization when one is
 * selected (requiring `org.content.create` there), otherwise it is personal
 * (organizationId = null). Deletion is gated by ownership OR org content-manage.
 *
 * Forward-compatible with Phase 10 (org subscriptions gate creation limits) and
 * Phase 12 (moderation hide/remove uses PostStatus + hiddenBy).
 */

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const flat = z.flattenError(error);
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(flat.fieldErrors)) {
    if (Array.isArray(value) && value.length > 0) out[key] = value as string[];
  }
  return out;
}

export async function createPostAction(
  input: CreatePostInput,
): Promise<OrgActionResult> {
  const user = await requireUser();

  const parsed = createPostSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  // Resolve the active org (membership re-verified in the DAL). When present,
  // the post is org-scoped and the caller must be allowed to create content.
  const active = await getActiveOrganization();
  if (active) {
    await requireOrgPermission(active.id, "org.content.create");
  }

  await db.post.create({
    data: {
      title: parsed.data.title,
      content: parsed.data.content?.trim() ? parsed.data.content.trim() : null,
      authorId: user.id,
      organizationId: active?.id ?? null,
      status: PostStatus.PUBLISHED,
    },
  });

  revalidatePath("/dashboard/posts");
  return {
    ok: true,
    message: active ? `Post added to ${active.name}.` : "Post created.",
  };
}

export async function deletePostAction(
  postId: string,
): Promise<OrgActionResult> {
  const user = await requireUser();

  const post = await db.post.findUnique({
    where: { id: postId },
    select: { id: true, authorId: true, organizationId: true },
  });
  if (!post) return { ok: false, message: "Post not found." };

  if (post.organizationId) {
    // Org post: the author or anyone with org content-manage may remove it.
    const membership = await getOrgMembership(post.organizationId);
    const canManage = membership
      ? canInOrg(membership.role, "org.content.manage")
      : false;
    if (post.authorId !== user.id && !canManage) {
      return { ok: false, message: "You can't delete this post." };
    }
  } else if (post.authorId !== user.id) {
    // Personal post: owner only (IDOR guard).
    return { ok: false, message: "You can't delete this post." };
  }

  await db.post.delete({ where: { id: postId } });

  revalidatePath("/dashboard/posts");
  return { ok: true, message: "Post deleted." };
}

/**
 * Report a post (Phase 12). Any ACTIVE signed-in user may flag content they can
 * see, writing an OPEN `Report` for the moderation queue. Guards: the reporter
 * must be ACTIVE (suspended/blocked accounts can't report), can't report their
 * own content, and can't stack duplicate OPEN reports on the same post. The
 * report is audited so the trail shows who flagged what.
 */
export async function reportPostAction(
  postId: string,
  input: ReportContentInput,
): Promise<OrgActionResult> {
  const user = await requireUser();

  if (!isActiveStatus(user.status)) {
    return {
      ok: false,
      message: "Your account can't report content right now.",
    };
  }

  const parsed = reportContentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  if (typeof postId !== "string" || postId.length === 0) {
    return { ok: false, message: "Invalid post." };
  }

  const post = await db.post.findUnique({
    where: { id: postId },
    select: { id: true, authorId: true, status: true },
  });
  if (!post || post.status === PostStatus.REMOVED) {
    return { ok: false, message: "Post not found." };
  }
  if (post.authorId === user.id) {
    return { ok: false, message: "You can't report your own content." };
  }

  // Prevent duplicate OPEN reports by the same user on the same post.
  if (await hasOpenReport(post.id, user.id)) {
    return {
      ok: false,
      message: "You've already reported this. A moderator will review it.",
    };
  }

  await db.report.create({
    data: {
      postId: post.id,
      reporterId: user.id,
      reason: parsed.data.reason,
      details: parsed.data.details?.trim() ? parsed.data.details.trim() : null,
    },
  });

  await writeAuditLog({
    action: "report.create",
    actorId: user.id,
    targetType: "post",
    targetId: post.id,
    metadata: { reason: parsed.data.reason, authorId: post.authorId },
  });

  revalidatePath("/dashboard/posts");
  revalidatePath("/moderation");
  return {
    ok: true,
    message: "Thanks — this has been reported to our moderators.",
  };
}
