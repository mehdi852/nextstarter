"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, LogOut, X } from "lucide-react";

import { signOut, useSession } from "@/lib/auth-client";
import {
  acceptInvitationAction,
  declineInvitationAction,
} from "@/app/invitations/actions";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * Accept / decline buttons on the invitation page. Accepting joins the org, sets
 * it as the active org (JWT `update`), and navigates into it.
 */
export function AcceptInvitation({ token }: { token: string }) {
  const router = useRouter();
  const { update } = useSession();
  const [pending, startTransition] = useTransition();

  const accept = () => {
    startTransition(async () => {
      const result = await acceptInvitationAction(token);
      if (result.ok) {
        if (result.activeOrg) await update({ activeOrgId: result.activeOrg.id });
        toast.success(result.message ?? "Invitation accepted.");
        router.push(
          result.slug ? `/dashboard/organizations/${result.slug}` : "/dashboard",
        );
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not accept invitation.");
        router.refresh();
      }
    });
  };

  const decline = () => {
    startTransition(async () => {
      const result = await declineInvitationAction(token);
      if (result.ok) {
        toast.success(result.message ?? "Invitation declined.");
        router.push("/dashboard");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not decline invitation.");
        router.refresh();
      }
    });
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Button onClick={accept} loading={pending} className="flex-1">
        <Check /> Accept invitation
      </Button>
      <Button
        onClick={decline}
        variant="outline"
        disabled={pending}
        className="flex-1"
      >
        <X /> Decline
      </Button>
    </div>
  );
}

/**
 * Sign out of the current account and return to this invitation URL — used when
 * the signed-in email doesn't match the invited address.
 */
export function SwitchAccountButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full"
      onClick={() => void signOut({ callbackUrl })}
    >
      <LogOut /> Sign out &amp; switch account
    </Button>
  );
}
