import type { Metadata } from "next";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";

import { requireUser } from "@/lib/dal";
import { listNotifications } from "@/lib/notifications";
import { PageHeader } from "@/components/dashboard/page-header";
import { NotificationsView } from "@/components/notifications/notifications-view";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const items = await listNotifications(user.id, 50);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Invitations, billing updates, moderation notices, and account activity in one place."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/settings/notifications">
              <SlidersHorizontal className="size-4" />
              Preferences
            </Link>
          </Button>
        }
      />

      {/* Content-derived key: remounts + reseeds the client view when the
          server data changes (e.g. after "mark all read" from the bell). */}
      <NotificationsView
        key={items.map((n) => `${n.id}${n.read ? 1 : 0}`).join(",")}
        items={items}
      />
    </div>
  );
}
