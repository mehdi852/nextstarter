"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, RefreshCw, X } from "lucide-react";

import { formatDate } from "@/lib/utils";
import {
  orgRoleBadgeVariant,
  orgRoleLabel,
} from "@/lib/validations/organization";
import {
  resendInvitationAction,
  revokeInvitationAction,
} from "@/app/dashboard/organizations/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export type PendingInvitation = {
  id: string;
  email: string;
  role: string;
  expiresAt: string | Date;
};

export function InvitationsList({
  organizationId,
  invitations,
}: {
  organizationId: string;
  invitations: PendingInvitation[];
}) {
  if (invitations.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No pending invitations.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {invitations.map((invitation) => (
        <InvitationRow
          key={invitation.id}
          organizationId={organizationId}
          invitation={invitation}
        />
      ))}
    </ul>
  );
}

function InvitationRow({
  organizationId,
  invitation,
}: {
  organizationId: string;
  invitation: PendingInvitation;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const resend = () => {
    startTransition(async () => {
      const result = await resendInvitationAction(organizationId, invitation.id);
      if (result.ok) {
        toast.success(result.message ?? "Invitation re-sent.");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not resend invitation.");
      }
    });
  };

  const revoke = () => {
    startTransition(async () => {
      const result = await revokeInvitationAction(organizationId, invitation.id);
      if (result.ok) {
        toast.success(result.message ?? "Invitation revoked.");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not revoke invitation.");
      }
    });
  };

  return (
    <li className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4.5">
        <Mail />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {invitation.email}
        </p>
        <p className="text-xs text-muted-foreground">
          Expires {formatDate(invitation.expiresAt)}
        </p>
      </div>
      <Badge variant={orgRoleBadgeVariant(invitation.role)}>
        {orgRoleLabel(invitation.role)}
      </Badge>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={resend}
          loading={pending}
        >
          <RefreshCw /> Resend
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={revoke}
          disabled={pending}
        >
          <X /> Revoke
        </Button>
      </div>
    </li>
  );
}
