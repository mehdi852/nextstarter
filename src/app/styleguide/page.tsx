import type { Metadata } from "next";

import { StyleguideClient } from "./styleguide-client";

/**
 * Hidden QA surface showcasing every design-system component in both themes.
 * Not linked anywhere and excluded from indexing. Used to visually verify the
 * system during development.
 */
export const metadata: Metadata = {
  title: "Style guide",
  description: "Internal component and design-token QA surface.",
  robots: { index: false, follow: false },
};

export default function StyleguidePage() {
  return <StyleguideClient />;
}
