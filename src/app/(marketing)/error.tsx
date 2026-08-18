"use client";

import { RouteError } from "@/components/route-error";

/**
 * Marketing route-group error boundary. Renders inside the marketing layout, so
 * the navbar and footer stay in place while the shared fallback replaces the
 * page content and logs the error.
 */
export default function MarketingError(props: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
}) {
  return <RouteError {...props} scope="marketing" />;
}
