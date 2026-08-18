"use client";

import { RouteError } from "@/components/route-error";

export default function DashboardError(props: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
}) {
  return (
    <RouteError
      {...props}
      scope="dashboard"
      description="We hit an unexpected error loading this part of your dashboard. Trying again usually does the trick."
      homeHref="/dashboard"
      homeLabel="Back to dashboard"
    />
  );
}
