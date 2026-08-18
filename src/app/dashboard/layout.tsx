import type { Metadata } from "next";

import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { getUserOrganizations } from "@/lib/organizations";
import { getNotificationSummary } from "@/lib/notifications";
import { can } from "@/lib/permissions";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AccountStatusNotice } from "@/components/dashboard/account-status-notice";
import { UserStatus } from "@/generated/prisma/client";

/** The dashboard is private — keep every page out of search indexes. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Dashboard layout — the DAL is the gate. `requireUser()` re-verifies the
 * session against the database and redirects signed-out visitors to sign-in
 * (the proxy performs the same redirect optimistically). A plain, serializable
 * user DTO plus the user's organizations (for the topbar switcher) are handed to
 * the Client chrome.
 *
 * Phase 12: exposes the moderator-only nav entry (`canModerate`) and renders a
 * restriction banner for non-ACTIVE (suspended) accounts with an appeal path.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const organizations = await getUserOrganizations(user.id);
  const canModerate = can(user, "moderation.access");
  const notifications = await getNotificationSummary(user.id, 8);

  // Only non-ACTIVE users need the extra read for the restriction banner.
  const restricted = user.status !== UserStatus.ACTIVE;
  const suspendedUntil = restricted
    ? (
        await db.user.findUnique({
          where: { id: user.id },
          select: { suspendedUntil: true },
        })
      )?.suspendedUntil ?? null
    : null;

  return (
    <DashboardShell
      user={{ name: user.name, email: user.email, image: user.image }}
      organizations={organizations.map((o) => ({
        id: o.id,
        name: o.name,
        slug: o.slug,
        image: o.image,
        role: o.role,
      }))}
      activeOrgId={user.activeOrgId}
      canModerate={canModerate}
      notificationCount={notifications.unreadCount}
      notificationItems={notifications.items}
    >
      {restricted ? (
        <div className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
          <AccountStatusNotice
            status={user.status}
            suspendedUntil={suspendedUntil}
          />
        </div>
      ) : null}
      {children}
    </DashboardShell>
  );
}
