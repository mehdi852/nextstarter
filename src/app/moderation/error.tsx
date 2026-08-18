"use client";

import { RouteError } from "@/components/route-error";

export default function ModerationError(props: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
}) {
  return (
    <RouteError
      {...props}
      scope="moderation"
      homeHref="/moderation"
      homeLabel="Back to moderation"
    />
  );
}
