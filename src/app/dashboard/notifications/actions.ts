"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";

/**
 * Notification Server Actions (Phase 15).
 *
 * OWNERSHIP CONTRACT — a user may only ever read or mutate their OWN
 * notifications. Every mutation re-authenticates via `requireUser()` and scopes
 * the write with `userId: user.id` in the `where` clause (using `updateMany` /
 * `deleteMany`, which affect 0 rows when the id belongs to someone else). A
 * count of 0 is reported as "not found" — a session cookie POSTing another
 * user's notification id can never flip its read state (the proxy does not
 * protect Server Actions).
 */

export type NotificationActionResult =
  | { ok: true; message?: string }
  | { ok: false; message: string };

/** Revalidate the bell (dashboard layout) + the inbox page after a mutation. */
function revalidateNotifications(): void {
  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/notifications");
}

export async function markNotificationReadAction(
  notificationId: string,
): Promise<NotificationActionResult> {
  const user = await requireUser();
  if (typeof notificationId !== "string" || notificationId.length === 0) {
    return { ok: false, message: "Invalid notification." };
  }

  const { count } = await db.notification.updateMany({
    // Ownership is enforced here: only the caller's own row can match.
    where: { id: notificationId, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  // count === 0 means: already read, or not the caller's notification.
  if (count === 0) {
    const exists = await db.notification.findFirst({
      where: { id: notificationId, userId: user.id },
      select: { id: true },
    });
    if (!exists) return { ok: false, message: "Notification not found." };
  }

  revalidateNotifications();
  return { ok: true };
}

export async function markNotificationUnreadAction(
  notificationId: string,
): Promise<NotificationActionResult> {
  const user = await requireUser();
  if (typeof notificationId !== "string" || notificationId.length === 0) {
    return { ok: false, message: "Invalid notification." };
  }

  const { count } = await db.notification.updateMany({
    where: { id: notificationId, userId: user.id, readAt: { not: null } },
    data: { readAt: null },
  });

  if (count === 0) {
    const exists = await db.notification.findFirst({
      where: { id: notificationId, userId: user.id },
      select: { id: true },
    });
    if (!exists) return { ok: false, message: "Notification not found." };
  }

  revalidateNotifications();
  return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<NotificationActionResult> {
  const user = await requireUser();

  const { count } = await db.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  revalidateNotifications();
  return {
    ok: true,
    message: count > 0 ? "All notifications marked as read." : "You're all caught up.",
  };
}

export async function deleteNotificationAction(
  notificationId: string,
): Promise<NotificationActionResult> {
  const user = await requireUser();
  if (typeof notificationId !== "string" || notificationId.length === 0) {
    return { ok: false, message: "Invalid notification." };
  }

  const { count } = await db.notification.deleteMany({
    where: { id: notificationId, userId: user.id },
  });
  if (count === 0) return { ok: false, message: "Notification not found." };

  revalidateNotifications();
  return { ok: true };
}
