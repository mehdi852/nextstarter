import type { Metadata } from "next";

import { requireModerator } from "@/lib/dal";
import { ModerationShell } from "@/components/moderation/moderation-shell";

/**
 * Moderation layout — the DAL is the authoritative gate. `requireModerator()`
 * re-verifies MODERATOR-or-above against the database (the proxy only
 * optimistically bounces signed-out visitors; a plain USER reaches here and
 * gets a 403 via `forbidden.tsx`). A serializable user DTO is handed to the
 * client shell.
 *
 * ACCESS DECISION (Phase 12): moderation lives at its own `/moderation` route
 * gated by `requireModerator()` — usable by MODERATOR and ADMIN — rather than
 * under the ADMIN-only `/admin`. The admin panel's Moderation link and the
 * dashboard's moderator-only nav entry both point here.
 */
export const metadata: Metadata = {
  title: { default: "Moderation", template: "%s · Moderation" },
  robots: { index: false, follow: false },
};

export default async function ModerationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const moderator = await requireModerator();

  return (
    <ModerationShell
      user={{
        name: moderator.name,
        email: moderator.email,
        image: moderator.image,
      }}
    >
      {children}
    </ModerationShell>
  );
}
