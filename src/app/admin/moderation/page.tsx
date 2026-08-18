import { redirect } from "next/navigation";

/**
 * The moderation toolset moved to the dedicated, `requireModerator()`-gated
 * `/moderation` surface (Phase 12) so MODERATORs — not just ADMINs — can use it.
 * This admin route now redirects there, keeping old links working. Admins are
 * MODERATOR-or-above, so they pass the gate on `/moderation`.
 */
export default function AdminModerationRedirect() {
  redirect("/moderation");
}
