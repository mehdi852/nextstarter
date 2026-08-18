"use client";

import { RouteError } from "@/components/route-error";

export default function AuthError(props: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
}) {
  return (
    <RouteError
      {...props}
      scope="auth"
      description="We couldn't complete that just now. Please try again."
    />
  );
}
