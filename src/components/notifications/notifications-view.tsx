"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BellOff, Check, RotateCcw, Trash2 } from "lucide-react";

import type { NotificationDTO } from "@/lib/notifications-shared";
import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
  markNotificationUnreadAction,
} from "@/app/dashboard/notifications/actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { NotificationItem } from "./notification-item";

/**
 * Full notifications inbox (client). Server-rendered list is seeded into local
 * state for optimistic mark-read / mark-unread / delete; every mutation also
 * calls the ownership-checked Server Action, which revalidates so the bell badge
 * and this list converge on server truth. The server page passes a content-
 * derived `key`, so a server-data change remounts + reseeds this view (no
 * ref/effect prop-syncing, which the React Compiler lint disallows).
 */
export function NotificationsView({
  items: initialItems,
}: {
  items: NotificationDTO[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [, startTransition] = useTransition();

  const unreadCount = items.filter((n) => !n.read).length;

  function activate(n: NotificationDTO) {
    if (!n.read) {
      setItems((list) =>
        list.map((it) => (it.id === n.id ? { ...it, read: true } : it)),
      );
      startTransition(async () => {
        await markNotificationReadAction(n.id);
      });
    }
    if (n.url) router.push(n.url);
  }

  function toggleRead(n: NotificationDTO) {
    const nextRead = !n.read;
    setItems((list) =>
      list.map((it) => (it.id === n.id ? { ...it, read: nextRead } : it)),
    );
    startTransition(async () => {
      const res = nextRead
        ? await markNotificationReadAction(n.id)
        : await markNotificationUnreadAction(n.id);
      if (!res.ok) toast.error(res.message);
    });
  }

  function remove(n: NotificationDTO) {
    setItems((list) => list.filter((it) => it.id !== n.id));
    startTransition(async () => {
      const res = await deleteNotificationAction(n.id);
      if (!res.ok) toast.error(res.message);
    });
  }

  function markAll() {
    if (unreadCount === 0) return;
    setItems((list) => list.map((it) => ({ ...it, read: true })));
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (res.ok && res.message) toast.success(res.message);
    });
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<BellOff />}
        title="No notifications yet"
        description="Invitations, billing updates, and account notices will show up here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {unreadCount > 0
            ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
            : "You're all caught up."}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={markAll}
          disabled={unreadCount === 0}
        >
          <Check className="size-4" />
          Mark all read
        </Button>
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-xl border bg-card">
        {items.map((n) => (
          <li key={n.id}>
            <NotificationItem
              notification={n}
              onActivate={() => activate(n)}
              actions={
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={n.read ? "Mark as unread" : "Mark as read"}
                    title={n.read ? "Mark as unread" : "Mark as read"}
                    onClick={() => toggleRead(n)}
                  >
                    {n.read ? (
                      <RotateCcw className="size-4" />
                    ) : (
                      <Check className="size-4" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete notification"
                    title="Delete notification"
                    onClick={() => remove(n)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </>
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
