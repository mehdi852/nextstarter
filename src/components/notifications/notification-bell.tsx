"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, Check } from "lucide-react";

import { cn } from "@/lib/utils";
import type { NotificationDTO } from "@/lib/notifications-shared";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/dashboard/notifications/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { NotificationItem } from "./notification-item";

/**
 * Topbar notification bell: unread badge + dropdown of the most recent items.
 *
 * The unread count and initial list are server-fetched (dashboard layout) and
 * kept fresh by `revalidatePath` on every mutation. Local state is seeded from
 * those props for instant optimistic updates; the parent passes a content-derived
 * `key` so a server-data change remounts this component and reseeds it (avoids
 * ref/effect prop-syncing that the React Compiler lint disallows). Opening the
 * panel additionally re-fetches `/api/notifications` (fetch-on-load) so items
 * that arrived since the last navigation appear. No realtime/websockets.
 */
export function NotificationBell({
  initialCount,
  initialItems,
}: {
  initialCount: number;
  initialItems: NotificationDTO[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(initialCount);
  const [items, setItems] = useState(initialItems);
  const [loading, setLoading] = useState(false);
  const [pending, startTransition] = useTransition();

  async function refresh() {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications?limit=8", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          unreadCount: number;
          items: NotificationDTO[];
        };
        setCount(data.unreadCount);
        setItems(data.items);
      }
    } catch {
      /* keep the last-known props; the badge stays server-accurate */
    } finally {
      setLoading(false);
    }
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) void refresh();
  }

  function activate(n: NotificationDTO) {
    setOpen(false);
    // Optimistic: mark read locally so the badge/row update instantly.
    if (!n.read) {
      setItems((list) =>
        list.map((it) => (it.id === n.id ? { ...it, read: true } : it)),
      );
      setCount((c) => Math.max(0, c - 1));
      startTransition(async () => {
        await markNotificationReadAction(n.id);
      });
    }
    if (n.url) router.push(n.url);
  }

  function markAll() {
    if (count === 0) return;
    setItems((list) => list.map((it) => ({ ...it, read: true })));
    setCount(0);
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (res.ok && res.message) toast.success(res.message);
    });
  }

  const badge = count > 99 ? "99+" : String(count);

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            count > 0 ? `Notifications, ${count} unread` : "Notifications"
          }
        >
          <Bell className="size-4.5" />
          {count > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground ring-2 ring-background">
              {badge}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden p-0"
      >
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-foreground">Notifications</p>
            {loading ? <Spinner className="size-3.5 text-muted-foreground" /> : null}
          </div>
          <button
            type="button"
            onClick={markAll}
            disabled={count === 0 || pending}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-40",
            )}
          >
            <Check className="size-3.5" />
            Mark all read
          </button>
        </div>

        <div className="max-h-[22rem] overflow-y-auto scrollbar-thin py-1">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-1 px-6 py-10 text-center">
              <Bell className="size-6 text-muted-foreground/60" />
              <p className="text-sm font-medium text-foreground">No notifications</p>
              <p className="text-xs text-muted-foreground">
                You&apos;re all caught up.
              </p>
            </div>
          ) : (
            items.map((n) => (
              <NotificationItem
                key={n.id}
                notification={n}
                compact
                onActivate={() => activate(n)}
              />
            ))
          )}
        </div>

        <div className="border-t p-1.5">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="w-full justify-center"
          >
            <Link href="/dashboard/notifications" onClick={() => setOpen(false)}>
              View all notifications
            </Link>
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
