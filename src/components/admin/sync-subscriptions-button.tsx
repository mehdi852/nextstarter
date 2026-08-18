"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { syncSubscriptionsFromStripeAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * Manual "resync from Stripe" trigger. In normal operation the webhook keeps the
 * local `Subscription` table authoritative; this reconciles drift. No-ops with a
 * notice when Stripe is unconfigured.
 */
export function SyncSubscriptionsButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const sync = () => {
    startTransition(async () => {
      const result = await syncSubscriptionsFromStripeAction();
      if (result.ok) {
        toast.success(result.message ?? "Synced.");
        router.refresh();
      } else {
        toast.error(result.message ?? "Sync unavailable.");
      }
    });
  };

  return (
    <Button type="button" variant="outline" loading={pending} onClick={sync}>
      <RefreshCw /> Sync from Stripe
    </Button>
  );
}
