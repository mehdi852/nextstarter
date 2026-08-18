"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis, ShieldCheck, Trash2, UserRound } from "lucide-react";

import { formatDate } from "@/lib/utils";
import {
  orgRoleBadgeVariant,
  orgRoleLabel,
} from "@/lib/validations/organization";
import {
  changeMemberRoleAction,
  removeMemberAction,
} from "@/app/dashboard/organizations/actions";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

export type OrgMember = {
  membershipId: string;
  userId: string;
  name: string | null;
  email: string;
  image: string | null;
  role: string;
  joinedAt: string | Date;
};

/**
 * Members table with per-row role changes + removal. Capability flags are
 * computed on the server (via `canInOrg`) and passed as booleans so this Client
 * Component never imports the Prisma client. The server actions re-check
 * authorization and the last-owner / self-target invariants regardless.
 */
export function MembersList({
  organizationId,
  members,
  viewerUserId,
  canManageRoles,
  canRemoveMembers,
}: {
  organizationId: string;
  members: OrgMember[];
  viewerUserId: string;
  canManageRoles: boolean;
  canRemoveMembers: boolean;
}) {
  return (
    <ul className="divide-y divide-border">
      {members.map((member) => (
        <MemberRow
          key={member.membershipId}
          organizationId={organizationId}
          member={member}
          isSelf={member.userId === viewerUserId}
          canManageRoles={canManageRoles}
          canRemoveMembers={canRemoveMembers}
        />
      ))}
    </ul>
  );
}

function MemberRow({
  organizationId,
  member,
  isSelf,
  canManageRoles,
  canRemoveMembers,
}: {
  organizationId: string;
  member: OrgMember;
  isSelf: boolean;
  canManageRoles: boolean;
  canRemoveMembers: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const isOwner = member.role === "OWNER";
  // Owners are managed only via "Transfer ownership"; you can't act on yourself
  // here (leave from the danger zone instead).
  const actionable = !isOwner && !isSelf;
  const showRoleActions = canManageRoles && actionable;
  const showRemove = canRemoveMembers && actionable;
  const hasMenu = showRoleActions || showRemove;

  const setRole = (role: "ADMIN" | "MEMBER") => {
    startTransition(async () => {
      const result = await changeMemberRoleAction(
        organizationId,
        member.membershipId,
        { role },
      );
      if (result.ok) {
        toast.success(result.message ?? "Role updated.");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not update role.");
      }
    });
  };

  const remove = () => {
    startTransition(async () => {
      const result = await removeMemberAction(organizationId, member.membershipId);
      if (result.ok) {
        toast.success(result.message ?? "Member removed.");
        setConfirmRemove(false);
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not remove member.");
      }
    });
  };

  const displayName = member.name ?? member.email;

  return (
    <li className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
      <Avatar size="sm" src={member.image} name={displayName} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {displayName}
          {isSelf ? (
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
              (You)
            </span>
          ) : null}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {member.email} · Joined {formatDate(member.joinedAt)}
        </p>
      </div>

      <Badge variant={orgRoleBadgeVariant(member.role)}>
        {orgRoleLabel(member.role)}
      </Badge>

      {hasMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Manage ${displayName}`}
              disabled={pending}
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {showRoleActions ? (
              member.role === "MEMBER" ? (
                <DropdownMenuItem onSelect={() => setRole("ADMIN")}>
                  <ShieldCheck /> Make admin
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => setRole("MEMBER")}>
                  <UserRound /> Make member
                </DropdownMenuItem>
              )
            ) : null}
            {showRoleActions && showRemove ? <DropdownMenuSeparator /> : null}
            {showRemove ? (
              <DropdownMenuItem
                destructive
                onSelect={() => setConfirmRemove(true)}
              >
                <Trash2 /> Remove from organization
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span className="w-8" aria-hidden="true" />
      )}

      <Dialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Remove {displayName}?</DialogTitle>
            <DialogDescription>
              They will immediately lose access to this organization. Any content
              they authored here remains. This can be undone by re-inviting them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              loading={pending}
              onClick={remove}
            >
              Remove member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}
