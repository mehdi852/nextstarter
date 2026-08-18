"use client";

import { Bell } from "lucide-react";

import { cn } from "@/lib/utils";
import type { NotificationDTO } from "@/lib/notifications-shared";
import { RelativeTime } from "./relative-time";
import { notificationChipClass, NOTIFICATION_ICON } from "./notification-meta";

/**
 * Presentational notification row shared by the topbar bell dropdown (compact)
 * and the full inbox page. The main content is a single button (activate =
 * navigate + mark read); optional trailing `actions` render as sibling buttons
 * so we never nest interactive elements.
 */
export function NotificationItem({
  notification,
  onActivate,
  actions,
  compact = false,
  className,
}: {
  notification: NotificationDTO;
  onActivate?: () => void;
  actions?: React.ReactNode;
  compact?: boolean;
  className?: string;
}) {
  const Icon = NOTIFICATION_ICON[notification.type] ?? Bell;
  const chip = notificationChipClass(notification.type);
  const unread = !notification.read;

  return (
    <div
      className={cn(
        "group relative flex items-start gap-1",
        unread && "bg-accent/40",
        className,
      )}
    >
      {/* Unread accent bar */}
      {unread ? (
        <span
          aria-hidden
          className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary"
        />
      ) : null}

      <button
        type="button"
        onClick={onActivate}
        disabled={!onActivate}
        className={cn(
          "flex min-w-0 flex-1 items-start gap-3 rounded-md px-3 text-left outline-none transition-colors",
          onActivate && "hover:bg-accent focus-visible:bg-accent",
          "focus-visible:ring-2 focus-visible:ring-ring",
          compact ? "py-2.5" : "py-3",
        )}
      >
        <span
          className={cn(
            "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full [&_svg]:size-4.5",
            chip,
          )}
        >
          <Icon aria-hidden />
        </span>

        <span className="min-w-0 flex-1 space-y-0.5">
          <span
            className={cn(
              "flex items-center gap-1.5 text-sm leading-snug",
              unread ? "font-semibold text-foreground" : "font-medium text-foreground/90",
            )}
          >
            <span className="min-w-0 flex-1 truncate">{notification.title}</span>
            {unread ? (
              <span
                aria-label="Unread"
                className="size-2 shrink-0 rounded-full bg-primary"
              />
            ) : null}
          </span>
          {notification.body ? (
            <span
              className={cn(
                "block text-sm text-muted-foreground",
                compact ? "line-clamp-2" : "line-clamp-3",
              )}
            >
              {notification.body}
            </span>
          ) : null}
          <RelativeTime
            iso={notification.createdAt}
            className="block text-xs text-muted-foreground/80"
          />
        </span>
      </button>

      {actions ? (
        <div className="flex shrink-0 items-center gap-0.5 pr-1.5 pt-2.5">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
