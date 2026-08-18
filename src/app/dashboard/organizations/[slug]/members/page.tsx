import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireOrgRole } from "@/lib/dal";
import { db } from "@/lib/db";
import { getOrganizationByHandle } from "@/lib/organizations";
import { canInOrg, ORG_ROLE_RANK } from "@/lib/permissions";
import { formatNumber } from "@/lib/utils";
import {
  InvitationsList,
  type PendingInvitation,
} from "@/components/organizations/invitations-list";
import {
  MembersList,
  type OrgMember,
} from "@/components/organizations/members-list";
import { InviteMemberForm } from "@/components/organizations/invite-member-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InvitationStatus, type OrgRole } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Members" };

export default async function OrganizationMembersPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const organization = await getOrganizationByHandle(slug);
  if (!organization) notFound();

  const { user, orgRole } = await requireOrgRole(organization.id);

  const canInvite = canInOrg(orgRole, "org.members.invite");
  const canManageRoles = canInOrg(orgRole, "org.members.role");
  const canRemoveMembers = canInOrg(orgRole, "org.members.remove");

  const [memberships, pending] = await Promise.all([
    db.membership.findMany({
      where: { organizationId: organization.id },
      select: {
        id: true,
        role: true,
        createdAt: true,
        user: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
    }),
    canInvite
      ? db.invitation.findMany({
          where: {
            organizationId: organization.id,
            status: InvitationStatus.PENDING,
          },
          orderBy: { createdAt: "desc" },
          select: { id: true, email: true, role: true, expiresAt: true },
        })
      : Promise.resolve([]),
  ]);

  const members: OrgMember[] = memberships
    .map((m) => ({
      membershipId: m.id,
      userId: m.user.id,
      name: m.user.name,
      email: m.user.email,
      image: m.user.image,
      role: m.role,
      joinedAt: m.createdAt,
    }))
    .sort((a, b) => {
      const rankDiff =
        ORG_ROLE_RANK[b.role as OrgRole] - ORG_ROLE_RANK[a.role as OrgRole];
      if (rankDiff !== 0) return rankDiff;
      return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
    });

  const invitations: PendingInvitation[] = pending.map((invite) => ({
    id: invite.id,
    email: invite.email,
    role: invite.role,
    expiresAt: invite.expiresAt,
  }));

  return (
    <div className="space-y-6">
      {canInvite ? (
        <Card>
          <CardHeader>
            <CardTitle>Invite a member</CardTitle>
            <CardDescription>
              Send an email invitation. They&apos;ll join once they accept.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InviteMemberForm organizationId={organization.id} />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Members ({formatNumber(members.length)})</CardTitle>
          <CardDescription>Everyone in this organization and their role.</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <MembersList
            organizationId={organization.id}
            members={members}
            viewerUserId={user.id}
            canManageRoles={canManageRoles}
            canRemoveMembers={canRemoveMembers}
          />
        </CardContent>
      </Card>

      {canInvite ? (
        <Card>
          <CardHeader>
            <CardTitle>Pending invitations</CardTitle>
            <CardDescription>
              Invitations awaiting acceptance. Resend or revoke them here.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <InvitationsList
              organizationId={organization.id}
              invitations={invitations}
            />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
