"use client";

import { signOut } from "@/lib/auth-client";
import {
  DashboardSidebar,
  DashboardSidebarMobile,
} from "@/components/dashboard/dashboard-sidebar";
import { OrgSwitcher, type SwitcherOrg } from "@/components/organizations/org-switcher";
import { UserMenu, type MenuUser } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NotificationBell } from "@/components/notifications/notification-bell";
import type { NotificationDTO } from "@/lib/notifications-shared";

/**
 * Client chrome for the dashboard: a sticky full-height sidebar (desktop) and a
 * sticky topbar with the mobile nav trigger, the organization switcher, theme
 * toggle, and — on mobile — the account menu (desktop shows it at the bottom of
 * the sidebar).
 *
 * The Server layout gates access via the DAL and passes a plain `user` DTO plus
 * the user's organizations + active org (for the switcher). Sign-out uses the
 * client `signOut` so the redirect is handled in the browser.
 */
export function DashboardShell({
  user,
  organizations,
  activeOrgId,
  canModerate = false,
  notificationCount = 0,
  notificationItems = [],
  children,
}: {
  user: MenuUser;
  organizations: SwitcherOrg[];
  activeOrgId: string | null;
  /** MODERATOR/ADMIN — reveals the moderator-only nav entry. */
  canModerate?: boolean;
  /** Unread notification count for the topbar bell badge (server-fetched). */
  notificationCount?: number;
  /** Most recent notifications shown in the bell dropdown (server-fetched). */
  notificationItems?: NotificationDTO[];
  children: React.ReactNode;
}) {
  const handleSignOut = () => {
    void signOut({ callbackUrl: "/" });
  };

  return (
    <div className="flex min-h-svh w-full">
      <DashboardSidebar
        user={user}
        onSignOut={handleSignOut}
        canModerate={canModerate}
        className="sticky top-0 hidden h-svh lg:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <DashboardSidebarMobile
            user={user}
            onSignOut={handleSignOut}
            canModerate={canModerate}
          />

          {/* Org switcher (Phase 9). */}
          <OrgSwitcher organizations={organizations} activeOrgId={activeOrgId} />

          <div className="min-w-0 flex-1" />

          <NotificationBell
            // Remount + reseed when the server-fetched data actually changes
            // (unread count or the items' ids/read state) — keeps the bell in
            // sync with server truth without ref/effect prop-syncing.
            key={`${notificationCount}:${notificationItems
              .map((n) => `${n.id}${n.read ? 1 : 0}`)
              .join(",")}`}
            initialCount={notificationCount}
            initialItems={notificationItems}
          />
          <ThemeToggle />
          <div className="lg:hidden">
            <UserMenu
              user={user}
              onSignOut={handleSignOut}
              variant="compact"
              side="bottom"
              align="end"
            />
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
