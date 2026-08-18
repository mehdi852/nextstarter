import type { Metadata } from "next";

import { requireAdmin } from "@/lib/dal";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  AppSettingsManager,
  type SettingView,
} from "@/components/admin/app-settings-manager";

export const metadata: Metadata = { title: "App settings" };

export default async function AdminSettingsPage() {
  await requireAdmin();

  const settings = await db.appSetting.findMany({ orderBy: { key: "asc" } });
  const view: SettingView[] = settings.map((s) => ({
    id: s.id,
    key: s.key,
    valueJson: JSON.stringify(s.value, null, 2),
    description: s.description,
    updatedAt: s.updatedAt,
  }));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Admin"
        title="App settings"
        description="Runtime key/value configuration, editable without a redeploy."
      />
      <AppSettingsManager settings={view} />
    </div>
  );
}
