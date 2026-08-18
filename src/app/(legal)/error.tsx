"use client";

import { RouteError } from "@/components/route-error";

export default function LegalError(props: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
}) {
  return <RouteError {...props} scope="legal" />;
}
