"use client";

import { useTransition } from "react";
import { CreditCard } from "lucide-react";

import { openBillingPortalAction } from "@/app/dashboard/billing/actions";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * "Manage billing" — opens the Stripe Customer Portal. On success the Server
 * Action redirects to Stripe (this promise never resolves). Otherwise it returns
 * a reason (unconfigured / no customer yet) that we surface via a toast.
 */
export function BillingManageButton({
  label = "Manage billing",
}: {
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await openBillingPortalAction();
          toast.error(result.message);
        })
      }
    >
      <CreditCard /> {label}
    </Button>
  );
}
