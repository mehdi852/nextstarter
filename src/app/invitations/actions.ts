"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { notifyOrganizationManagers } from "@/lib/notifications";
import type { OrgActionResult } from "@/lib/validations/organization";
import { InvitationStatus } from "@/generated/prisma/client";

/**
 * Invitation acceptance Server Actions (Phase 9).
 *
 * Both re-authenticate via the DAL and re-verify the token AND that the invited
 * email matches the signed-in account — the token alone is a bearer credential,
 * but membership must never be granted to the wrong account. Expired/used/
 * revoked tokens are handled explicitly.
 */

export async function acceptInvitationAction(
  token: string,
): Promise<OrgActionResult> {
  const user = await requireUser();

  const invitation = await db.invitation.findUnique({
    where: { token },
    select: {
      id: true,
      organizationId: true,
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      organization: { select: { name: true, slug: true } },
    },
  });

  if (!invitation) {
    return { ok: false, message: "This invitation link is invalid." };
  }
  if (invitation.status === InvitationStatus.ACCEPTED) {
    return { ok: false, message: "This invitation has already been accepted." };
  }
  if (invitation.status === InvitationStatus.REVOKED) {
    return { ok: false, message: "This invitation has been revoked." };
  }
  if (
    invitation.status === InvitationStatus.EXPIRED ||
    invitation.expiresAt.getTime() < Date.now()
  ) {
    if (invitation.status !== InvitationStatus.EXPIRED) {
      await db.invitation.update({
        where: { id: invitation.id },
        data: { status: InvitationStatus.EXPIRED },
      });
    }
    return { ok: false, message: "This invitation has expired." };
  }

  // The invite is addressed to a specific email — enforce it against the
  // signed-in account (case-insensitive) so it can't be redeemed by anyone else.
  if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
    return {
      ok: false,
      message: `This invitation is for ${invitation.email}. Sign in with that account to accept it.`,
    };
  }

  // Idempotent: create the membership only if it doesn't already exist.
  const existing = await db.membership.findUnique({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId: invitation.organizationId,
      },
    },
    select: { id: true },
  });
  if (!existing) {
    await db.membership.create({
      data: {
        userId: user.id,
        organizationId: invitation.organizationId,
        role: invitation.role,
      },
    });
  }

  await db.invitation.update({
    where: { id: invitation.id },
    data: { status: InvitationStatus.ACCEPTED, acceptedAt: new Date() },
  });

  await db.auditLog.create({
    data: {
      action: "org.invite.accept",
      actorId: user.id,
      organizationId: invitation.organizationId,
      targetType: "invitation",
      targetId: invitation.id,
    },
  });

  // Tell the org's owners/admins a new member joined (in-app + email fan-out,
  // gated per-recipient on their organization-email preference). Skip when the
  // person was already a member (idempotent re-accept) or is themselves a manager.
  if (!existing) {
    const joiner = user.name ?? user.email;
    await notifyOrganizationManagers(
      invitation.organizationId,
      {
        type: "ORG_MEMBER_JOINED",
        title: `${joiner} joined ${invitation.organization.name}`,
        body: `${joiner} accepted their invitation and is now a ${invitation.role.toLowerCase()} of ${invitation.organization.name}.`,
        url: `/dashboard/organizations/${invitation.organization.slug}/members`,
        email: { ctaLabel: "View members" },
      },
      { excludeUserId: user.id },
    );
  }

  revalidatePath("/dashboard", "layout");
  return {
    ok: true,
    orgId: invitation.organizationId,
    slug: invitation.organization.slug,
    activeOrg: { id: invitation.organizationId },
    message: `Welcome to ${invitation.organization.name}!`,
  };
}

export async function declineInvitationAction(
  token: string,
): Promise<OrgActionResult> {
  const user = await requireUser();

  const invitation = await db.invitation.findUnique({
    where: { token },
    select: { id: true, email: true, status: true },
  });
  if (!invitation) {
    return { ok: false, message: "This invitation link is invalid." };
  }
  if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
    return { ok: false, message: "This invitation isn't addressed to you." };
  }

  if (invitation.status === InvitationStatus.PENDING) {
    await db.invitation.update({
      where: { id: invitation.id },
      data: { status: InvitationStatus.REVOKED },
    });
  }

  return { ok: true, message: "Invitation declined." };
}
