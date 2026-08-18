import type { Metadata } from "next";

import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { NotificationPreferencesForm } from "@/components/dashboard/notification-preferences-form";
import type { NotificationPreferencesInput } from "@/lib/validations/account";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Notifications" };

// Mirrors the Prisma `NotificationPreference` model defaults.
const DEFAULT_PREFERENCES: NotificationPreferencesInput = {
  emailEnabled: true,
  inAppEnabled: true,
  emailProduct: true,
  emailSecurity: true,
  emailBilling: true,
  emailOrganization: true,
  emailModeration: true,
  emailMarketing: false,
};

export default async function NotificationsSettingsPage() {
  const user = await requireUser();
  const prefs = await db.notificationPreference.findUnique({
    where: { userId: user.id },
  });

  const defaults: NotificationPreferencesInput = prefs
    ? {
        emailEnabled: prefs.emailEnabled,
        inAppEnabled: prefs.inAppEnabled,
        emailProduct: prefs.emailProduct,
        emailSecurity: prefs.emailSecurity,
        emailBilling: prefs.emailBilling,
        emailOrganization: prefs.emailOrganization,
        emailModeration: prefs.emailModeration,
        emailMarketing: prefs.emailMarketing,
      }
    : DEFAULT_PREFERENCES;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notification preferences</CardTitle>
        <CardDescription>
          Choose how and when we contact you.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <NotificationPreferencesForm defaults={defaults} />
      </CardContent>
    </Card>
  );
}
