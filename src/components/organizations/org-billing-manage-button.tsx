"use client";

import { useTransition } from "react";
import { CreditCard } from "lucide-react";

import { openOrgBillingPortalAction } from "@/app/dashboard/organizations/[slug]/billing/actions";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * "Manage billing" for an organization — opens the Stripe Customer Portal. On
 * success the Server Action redirects to Stripe (this promise never resolves);
 * otherwise a reason is toasted.
 */
export function OrgBillingManageButton({
  organizationId,
  label = "Manage billing",
}: {
  organizationId: string;
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await openOrgBillingPortalAction(organizationId);
          toast.error(result.message);
        })
      }
    >
      <CreditCard /> {label}
    </Button>
  );
}
