"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import {
  requireOrgPermission,
  requireOrgRole,
  requireUser,
} from "@/lib/dal";
import {
  countOrgOwners,
  generateUniqueOrgSlug,
  orgLogoObjectPath,
} from "@/lib/organizations";
import {
  createUploadUrl,
  deleteObjects,
  getPublicUrl,
  STORAGE_BUCKETS,
} from "@/lib/storage";
import { generateInvitationToken, INVITATION_TOKEN_TTL_MS } from "@/lib/tokens";
import { sendOrganizationInviteEmail } from "@/lib/mail";
import { createNotification } from "@/lib/notifications";
import { cancelSubscriptionsForOrganization } from "@/lib/billing";
import {
  changeMemberRoleSchema,
  createOrganizationSchema,
  deleteOrganizationSchema,
  inviteMemberSchema,
  orgLogoUploadSchema,
  transferOwnershipSchema,
  updateOrganizationSchema,
  type ChangeMemberRoleInput,
  type CreateOrganizationInput,
  type DeleteOrganizationInput,
  type InviteMemberInput,
  type OrgActionResult,
  type OrgLogoUploadInput,
  type TransferOwnershipInput,
  type UpdateOrganizationInput,
} from "@/lib/validations/organization";
import {
  InvitationStatus,
  OrgRole,
  Prisma,
} from "@/generated/prisma/client";

/**
 * Organization Server Actions (Phase 9 — multi-tenant).
 *
 * EVERY action re-authenticates through the DAL and re-checks org authorization
 * with `requireOrgRole()` / `requireOrgPermission()` (the proxy does NOT protect
 * Server Actions — a valid session cookie can POST here directly). Inputs are
 * re-validated with zod and org invariants (last-owner, ownership) are enforced
 * server-side regardless of what the client UI shows.
 *
 * Actions return a discriminated `OrgActionResult`. When `activeOrg` is present
 * the client mirrors it into the JWT via `useSession().update({ activeOrgId })`
 * so the active organization follows create/leave/delete.
 */

function appUrl(path: string): string {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return `${base}${path}`;
}

/** Flatten a zod error into `OrgActionResult.fieldErrors`. */
function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const flat = z.flattenError(error);
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(flat.fieldErrors)) {
    if (Array.isArray(value) && value.length > 0) out[key] = value as string[];
  }
  return out;
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

/**
 * Create an organization: the caller becomes its OWNER (single transaction) and
 * it is returned as the new active org. Slug collisions are resolved by
 * auto-suffixing so creation is race-safe and never dead-ends.
 */
export async function createOrganizationAction(
  input: CreateOrganizationInput,
): Promise<OrgActionResult> {
  const user = await requireUser();

  const parsed = createOrganizationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const { name } = parsed.data;
  let slug = parsed.data.slug;

  // Resolve a globally-unique slug up front (auto-suffix if the desired one is
  // taken), then retry once more on the off chance of a concurrent race.
  const clash = await db.organization.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (clash) slug = await generateUniqueOrgSlug(slug);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const org = await db.organization.create({
        data: {
          name,
          slug,
          memberships: { create: { userId: user.id, role: OrgRole.OWNER } },
        },
        select: { id: true, slug: true },
      });

      await db.auditLog.create({
        data: {
          action: "org.create",
          actorId: user.id,
          organizationId: org.id,
          targetType: "organization",
          targetId: org.id,
        },
      });

      revalidatePath("/dashboard", "layout");
      return {
        ok: true,
        orgId: org.id,
        slug: org.slug,
        activeOrg: { id: org.id },
        message: "Organization created.",
      };
    } catch (error) {
      if (isUniqueViolation(error) && attempt === 0) {
        slug = await generateUniqueOrgSlug(slug);
        continue;
      }
      throw error;
    }
  }

  return { ok: false, fieldErrors: { slug: ["That slug is already taken."] } };
}

// ---------------------------------------------------------------------------
// Settings — rename / slug
// ---------------------------------------------------------------------------

export async function updateOrganizationAction(
  organizationId: string,
  input: UpdateOrganizationInput,
): Promise<OrgActionResult> {
  const { user } = await requireOrgPermission(organizationId, "org.settings.manage");

  const parsed = updateOrganizationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const { name, slug } = parsed.data;

  const clash = await db.organization.findFirst({
    where: { slug, NOT: { id: organizationId } },
    select: { id: true },
  });
  if (clash) {
    return { ok: false, fieldErrors: { slug: ["That slug is already taken."] } };
  }

  const previous = await db.organization.findUnique({
    where: { id: organizationId },
    select: { slug: true },
  });

  try {
    const org = await db.organization.update({
      where: { id: organizationId },
      data: { name, slug },
      select: { slug: true },
    });

    await db.auditLog.create({
      data: {
        action: "org.update",
        actorId: user.id,
        organizationId,
        targetType: "organization",
        targetId: organizationId,
        metadata: { name, slug },
      },
    });

    revalidatePath("/dashboard", "layout");
    if (previous?.slug) {
      revalidatePath(`/dashboard/organizations/${previous.slug}`, "layout");
    }
    return { ok: true, slug: org.slug, message: "Organization updated." };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        ok: false,
        fieldErrors: { slug: ["That slug is already taken."] },
      };
    }
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Settings — logo (Supabase Storage, direct signed upload)
// ---------------------------------------------------------------------------

type UploadUrlResult =
  | { ok: true; signedUrl: string; path: string; publicUrl: string }
  | { ok: false; error: string };

export async function createOrgLogoUploadUrlAction(
  organizationId: string,
  input: OrgLogoUploadInput,
): Promise<UploadUrlResult> {
  await requireOrgPermission(organizationId, "org.settings.manage");

  const parsed = orgLogoUploadSchema.safeParse(input);
  if (!parsed.success) {
    const flat = z.flattenError(parsed.error);
    const message =
      Object.values(flat.fieldErrors).flat()[0] ??
      flat.formErrors[0] ??
      "Invalid file.";
    return { ok: false, error: message };
  }

  const path = orgLogoObjectPath(organizationId, parsed.data.filename);
  try {
    const target = await createUploadUrl(STORAGE_BUCKETS.avatars, path, {
      upsert: true,
    });
    const publicUrl = getPublicUrl(STORAGE_BUCKETS.avatars, path);
    return { ok: true, signedUrl: target.signedUrl, path: target.path, publicUrl };
  } catch (error) {
    console.error("[org-logo] failed to create signed upload URL:", error);
    return {
      ok: false,
      error:
        "Logo uploads aren't available yet — Supabase Storage keys are not configured.",
    };
  }
}

export async function setOrgLogoAction(
  organizationId: string,
  path: string,
): Promise<OrgActionResult> {
  await requireOrgPermission(organizationId, "org.settings.manage");

  // IDOR guard: the object must live under this org's namespace.
  if (typeof path !== "string" || !path.startsWith(`org/${organizationId}/`)) {
    return { ok: false, message: "Invalid upload path." };
  }

  let publicUrl: string;
  try {
    publicUrl = getPublicUrl(STORAGE_BUCKETS.avatars, path);
  } catch {
    return { ok: false, message: "Logo uploads aren't available yet." };
  }

  const versioned = `${publicUrl}?v=${Date.now()}`;
  await db.organization.update({
    where: { id: organizationId },
    data: { image: versioned },
  });

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Logo updated." };
}

export async function removeOrgLogoAction(
  organizationId: string,
): Promise<OrgActionResult> {
  await requireOrgPermission(organizationId, "org.settings.manage");

  await db.organization.update({
    where: { id: organizationId },
    data: { image: null },
  });

  try {
    const paths = ["png", "jpg", "jpeg", "webp", "gif"].map(
      (ext) => `org/${organizationId}/logo.${ext}`,
    );
    await deleteObjects(STORAGE_BUCKETS.avatars, paths);
  } catch {
    /* ignore — Storage unconfigured or object absent */
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Logo removed." };
}

// ---------------------------------------------------------------------------
// Invitations — send / revoke / resend
// ---------------------------------------------------------------------------

export async function inviteMemberAction(
  organizationId: string,
  input: InviteMemberInput,
): Promise<OrgActionResult> {
  const { user } = await requireOrgPermission(organizationId, "org.members.invite");

  const parsed = inviteMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const { email, role } = parsed.data;

  // Already a member?
  const existingUser = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existingUser) {
    const membership = await db.membership.findUnique({
      where: {
        userId_organizationId: {
          userId: existingUser.id,
          organizationId,
        },
      },
      select: { id: true },
    });
    if (membership) {
      return {
        ok: false,
        fieldErrors: { email: ["That person is already a member."] },
      };
    }
  }

  const token = generateInvitationToken();
  const expiresAt = new Date(Date.now() + INVITATION_TOKEN_TTL_MS);

  // One outstanding invitation per (org, email): re-inviting refreshes it.
  await db.invitation.upsert({
    where: { organizationId_email: { organizationId, email } },
    create: {
      organizationId,
      email,
      role: role as OrgRole,
      token,
      expiresAt,
      status: InvitationStatus.PENDING,
      invitedById: user.id,
    },
    update: {
      role: role as OrgRole,
      token,
      expiresAt,
      status: InvitationStatus.PENDING,
      invitedById: user.id,
      acceptedAt: null,
    },
  });

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { name: true },
  });

  await sendOrganizationInviteEmail(email, appUrl(`/invitations/${token}`), {
    organizationName: org?.name ?? "the organization",
    inviterName: user.name,
    role,
  });

  // If the invitee already has an account, surface the invite in-app too (the
  // email above is the primary channel, so no notification email fan-out here).
  if (existingUser) {
    await createNotification({
      userId: existingUser.id,
      type: "ORG_INVITATION",
      title: `You've been invited to join ${org?.name ?? "an organization"}`,
      body: `${user.name ?? "A teammate"} invited you as ${role}. Review and accept your invitation.`,
      url: `/invitations/${token}`,
    });
  }

  await db.auditLog.create({
    data: {
      action: "org.invite.send",
      actorId: user.id,
      organizationId,
      targetType: "invitation",
      metadata: { email, role },
    },
  });

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `Invitation sent to ${email}.` };
}

export async function revokeInvitationAction(
  organizationId: string,
  invitationId: string,
): Promise<OrgActionResult> {
  const { user } = await requireOrgPermission(organizationId, "org.members.invite");

  const invitation = await db.invitation.findUnique({
    where: { id: invitationId },
    select: { id: true, organizationId: true, status: true, email: true },
  });
  if (!invitation || invitation.organizationId !== organizationId) {
    return { ok: false, message: "Invitation not found." };
  }
  if (invitation.status !== InvitationStatus.PENDING) {
    return { ok: false, message: "That invitation is no longer pending." };
  }

  await db.invitation.update({
    where: { id: invitationId },
    data: { status: InvitationStatus.REVOKED },
  });

  await db.auditLog.create({
    data: {
      action: "org.invite.revoke",
      actorId: user.id,
      organizationId,
      targetType: "invitation",
      targetId: invitationId,
      metadata: { email: invitation.email },
    },
  });

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Invitation revoked." };
}

export async function resendInvitationAction(
  organizationId: string,
  invitationId: string,
): Promise<OrgActionResult> {
  const { user } = await requireOrgPermission(organizationId, "org.members.invite");

  const invitation = await db.invitation.findUnique({
    where: { id: invitationId },
    select: {
      id: true,
      organizationId: true,
      status: true,
      email: true,
      role: true,
    },
  });
  if (!invitation || invitation.organizationId !== organizationId) {
    return { ok: false, message: "Invitation not found." };
  }
  if (invitation.status !== InvitationStatus.PENDING) {
    return { ok: false, message: "That invitation is no longer pending." };
  }

  const token = generateInvitationToken();
  const expiresAt = new Date(Date.now() + INVITATION_TOKEN_TTL_MS);
  await db.invitation.update({
    where: { id: invitationId },
    data: { token, expiresAt },
  });

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { name: true },
  });
  await sendOrganizationInviteEmail(invitation.email, appUrl(`/invitations/${token}`), {
    organizationName: org?.name ?? "the organization",
    inviterName: user.name,
    role: invitation.role,
  });

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `Invitation re-sent to ${invitation.email}.` };
}

// ---------------------------------------------------------------------------
// Members — change role / remove
// ---------------------------------------------------------------------------

export async function changeMemberRoleAction(
  organizationId: string,
  membershipId: string,
  input: ChangeMemberRoleInput,
): Promise<OrgActionResult> {
  const { user } = await requireOrgPermission(organizationId, "org.members.role");

  const parsed = changeMemberRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid role." };
  }

  const target = await db.membership.findUnique({
    where: { id: membershipId },
    select: { id: true, role: true, userId: true, organizationId: true },
  });
  if (!target || target.organizationId !== organizationId) {
    return { ok: false, message: "Member not found." };
  }
  if (target.userId === user.id) {
    return { ok: false, message: "You can't change your own role." };
  }
  if (target.role === OrgRole.OWNER) {
    return {
      ok: false,
      message: "Change ownership from the “Transfer ownership” action instead.",
    };
  }

  await db.membership.update({
    where: { id: membershipId },
    data: { role: parsed.data.role as OrgRole },
  });

  await db.auditLog.create({
    data: {
      action: "org.member.role",
      actorId: user.id,
      organizationId,
      targetType: "membership",
      targetId: membershipId,
      metadata: { role: parsed.data.role },
    },
  });

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Member role updated." };
}

export async function removeMemberAction(
  organizationId: string,
  membershipId: string,
): Promise<OrgActionResult> {
  const { user } = await requireOrgPermission(organizationId, "org.members.remove");

  const target = await db.membership.findUnique({
    where: { id: membershipId },
    select: { id: true, role: true, userId: true, organizationId: true },
  });
  if (!target || target.organizationId !== organizationId) {
    return { ok: false, message: "Member not found." };
  }
  if (target.userId === user.id) {
    return { ok: false, message: "Use “Leave organization” to remove yourself." };
  }
  if (target.role === OrgRole.OWNER) {
    return {
      ok: false,
      message: "You can't remove an owner. Transfer ownership first.",
    };
  }

  await db.membership.delete({ where: { id: membershipId } });

  await db.auditLog.create({
    data: {
      action: "org.member.remove",
      actorId: user.id,
      organizationId,
      targetType: "membership",
      targetId: membershipId,
      metadata: { removedUserId: target.userId },
    },
  });

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Member removed." };
}

// ---------------------------------------------------------------------------
// Transfer ownership (atomic OWNER swap)
// ---------------------------------------------------------------------------

export async function transferOwnershipAction(
  organizationId: string,
  input: TransferOwnershipInput,
): Promise<OrgActionResult> {
  const { user } = await requireOrgPermission(organizationId, "org.transfer");

  const parsed = transferOwnershipSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const target = await db.membership.findUnique({
    where: { id: parsed.data.membershipId },
    select: { id: true, userId: true, organizationId: true },
  });
  if (!target || target.organizationId !== organizationId) {
    return { ok: false, message: "Select a member of this organization." };
  }
  if (target.userId === user.id) {
    return { ok: false, message: "You're already the owner." };
  }

  const current = await db.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
    select: { id: true },
  });
  if (!current) {
    return { ok: false, message: "You're not a member of this organization." };
  }

  // Atomic swap: outgoing owner -> ADMIN, incoming member -> OWNER.
  await db.$transaction([
    db.membership.update({
      where: { id: current.id },
      data: { role: OrgRole.ADMIN },
    }),
    db.membership.update({
      where: { id: target.id },
      data: { role: OrgRole.OWNER },
    }),
  ]);

  await db.auditLog.create({
    data: {
      action: "org.transfer",
      actorId: user.id,
      organizationId,
      targetType: "membership",
      targetId: target.id,
      metadata: { newOwnerUserId: target.userId },
    },
  });

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Ownership transferred." };
}

// ---------------------------------------------------------------------------
// Danger zone — leave / delete
// ---------------------------------------------------------------------------

export async function leaveOrganizationAction(
  organizationId: string,
): Promise<OrgActionResult> {
  const { user } = await requireOrgRole(organizationId, OrgRole.MEMBER);

  const membership = await db.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
    select: { id: true, role: true },
  });
  if (!membership) {
    return { ok: false, message: "You're not a member of this organization." };
  }

  // The last OWNER cannot orphan the organization.
  if (membership.role === OrgRole.OWNER) {
    const owners = await countOrgOwners(organizationId);
    if (owners <= 1) {
      return {
        ok: false,
        message:
          "You're the only owner. Transfer ownership or delete the organization first.",
      };
    }
  }

  await db.membership.delete({ where: { id: membership.id } });

  await db.auditLog.create({
    data: {
      action: "org.member.leave",
      actorId: user.id,
      organizationId,
      targetType: "membership",
      targetId: membership.id,
    },
  });

  revalidatePath("/dashboard", "layout");
  return {
    ok: true,
    message: "You left the organization.",
    activeOrg: user.activeOrgId === organizationId ? { id: null } : undefined,
  };
}

export async function deleteOrganizationAction(
  organizationId: string,
  input: DeleteOrganizationInput,
): Promise<OrgActionResult> {
  const { user } = await requireOrgPermission(organizationId, "org.delete");

  const parsed = deleteOrganizationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { slug: true, name: true },
  });
  if (!org) return { ok: false, message: "Organization not found." };

  if (parsed.data.confirmation.trim() !== org.slug) {
    return {
      ok: false,
      fieldErrors: { confirmation: [`Type "${org.slug}" to confirm.`] },
    };
  }

  // SEAM (Phase 10 — Stripe): cancel org subscriptions at the provider first.
  await cancelSubscriptionsForOrganization(organizationId);

  // Record the deletion before the cascade nulls the audit row's org link.
  await db.auditLog.create({
    data: {
      action: "org.delete",
      actorId: user.id,
      organizationId,
      targetType: "organization",
      targetId: organizationId,
      metadata: { name: org.name, slug: org.slug },
    },
  });

  // Cascade removes memberships, invitations, org posts, subscriptions, api keys.
  await db.organization.delete({ where: { id: organizationId } });

  revalidatePath("/dashboard", "layout");
  return {
    ok: true,
    message: `“${org.name}” was deleted.`,
    activeOrg: user.activeOrgId === organizationId ? { id: null } : undefined,
  };
}
