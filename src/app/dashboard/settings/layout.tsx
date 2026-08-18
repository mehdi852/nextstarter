import { requireUser } from "@/lib/dal";
import { PageHeader } from "@/components/dashboard/page-header";
import { SettingsNav } from "@/components/dashboard/settings-nav";

/** Settings shell: DAL-gated, with underlined tab navigation across sub-routes. */
export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your profile, account, notifications, and security."
      />
      <SettingsNav />
      <div className="pt-2">{children}</div>
    </div>
  );
}
