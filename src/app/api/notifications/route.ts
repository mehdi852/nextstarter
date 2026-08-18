import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/dal";
import { getNotificationSummary } from "@/lib/notifications";

/**
 * GET /api/notifications — the notification bell's fetch-on-load source.
 *
 * Returns `{ unreadCount, items }` for the SIGNED-IN caller only. Auth is via the
 * DAL's `getCurrentUser()` (DB re-verified; blocked/invalidated tokens resolve to
 * null → 401). Ownership is inherent: the query is scoped to `user.id`, so a user
 * can only ever read their OWN notifications. Never cached.
 *
 * Realtime is intentionally NOT used (no websockets). The topbar bell + inbox are
 * server-rendered with the unread count and revalidated on every mutation; this
 * endpoint lets the open dropdown pull the freshest list without a full nav.
 */

// Prisma's pg driver adapter requires the Node.js runtime (not Edge).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limitParam = Number(new URL(request.url).searchParams.get("limit"));
  const limit =
    Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 20) : 8;

  const summary = await getNotificationSummary(user.id, limit);
  return NextResponse.json(summary, {
    headers: { "Cache-Control": "no-store" },
  });
}
