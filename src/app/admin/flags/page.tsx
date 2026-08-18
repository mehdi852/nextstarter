import type { Metadata } from "next";

import { requireAdmin } from "@/lib/dal";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  FeatureFlagsManager,
  type FlagView,
} from "@/components/admin/feature-flags-manager";

export const metadata: Metadata = { title: "Feature flags" };

export default async function AdminFlagsPage() {
  await requireAdmin();

  const flags = await db.featureFlag.findMany({ orderBy: { key: "asc" } });
  const view: FlagView[] = flags.map((f) => ({
    id: f.id,
    key: f.key,
    name: f.name,
    description: f.description,
    enabled: f.enabled,
    rolloutPercentage: f.rolloutPercentage,
    updatedAt: f.updatedAt,
  }));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Admin"
        title="Feature flags"
        description="Gate features behind a boolean toggle or a gradual rollout percentage."
      />
      <FeatureFlagsManager flags={view} />
    </div>
  );
}
