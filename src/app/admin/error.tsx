"use client";

import { RouteError } from "@/components/route-error";

export default function AdminError(props: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
}) {
  return (
    <RouteError
      {...props}
      scope="admin"
      homeHref="/admin"
      homeLabel="Back to admin"
    />
  );
}
