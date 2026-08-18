import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { formatDate } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/**
 * User-facing account-restriction banner (Phase 12). Rendered at the top of the
 * dashboard when the signed-in user is not ACTIVE. A SUSPENDED user keeps a
 * session (per the Phase 4/8 model) but is blocked from gated actions — this
 * explains the state and offers an appeal path to `/contact` (Phase 13 builds
 * the form). BANNED/DELETED accounts never hold a session, so in practice this
 * only renders for SUSPENDED.
 */
export function AccountStatusNotice({
  status,
  suspendedUntil,
}: {
  status: string;
  suspendedUntil?: Date | string | null;
}) {
  if (status === "ACTIVE") return null;

  const isSuspended = status === "SUSPENDED";
  const until = suspendedUntil ? new Date(suspendedUntil) : null;

  return (
    <Alert variant="warning" icon={<ShieldAlert />}>
      <AlertTitle>
        {isSuspended ? "Your account is suspended" : "Your account is restricted"}
      </AlertTitle>
      <AlertDescription>
        <p>
          {isSuspended
            ? "A moderator has temporarily restricted your account, so some actions are unavailable."
            : "Your account is restricted, so some actions are unavailable."}
          {until ? (
            <>
              {" "}
              The suspension lifts on{" "}
              <span className="font-medium text-foreground">
                {formatDate(until, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
              .
            </>
          ) : null}
        </p>
        <div className="mt-3">
          <Link
            href="/contact"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Appeal or contact support
          </Link>
        </div>
      </AlertDescription>
    </Alert>
  );
}
