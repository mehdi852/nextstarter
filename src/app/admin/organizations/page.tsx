import type { Metadata } from "next";
import { Building2, CreditCard, Users as UsersIcon } from "lucide-react";

import { requireAdmin } from "@/lib/dal";
import { listAdminOrganizations } from "@/lib/admin";
import { formatNumber } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { OrgsTable } from "@/components/admin/orgs-table";

export const metadata: Metadata = { title: "Organizations" };

export default async function AdminOrganizationsPage() {
  await requireAdmin();
  const organizations = await listAdminOrganizations();

  const totalMembers = organizations.reduce((sum, o) => sum + o.memberCount, 0);
  const paid = organizations.filter((o) => o.planId !== "FREE").length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Admin"
        title="Organizations"
        description="Every team on the platform, with member counts and subscription status."
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Organizations"
          value={formatNumber(organizations.length)}
          icon={Building2}
        />
        <StatCard
          label="Total members"
          value={formatNumber(totalMembers)}
          icon={UsersIcon}
        />
        <StatCard
          label="Paid teams"
          value={formatNumber(paid)}
          icon={CreditCard}
          accent={paid > 0 ? "success" : "muted"}
        />
      </section>

      <OrgsTable organizations={organizations} />
    </div>
  );
}
