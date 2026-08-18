import type { Metadata } from "next";
import { ShieldCheck, UserRound, Users as UsersIcon } from "lucide-react";

import { requireAdmin } from "@/lib/dal";
import { listAdminUsers } from "@/lib/admin";
import { formatNumber } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { UsersTable } from "@/components/admin/users-table";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage() {
  await requireAdmin();
  const users = await listAdminUsers();

  const active = users.filter((u) => u.status === "ACTIVE").length;
  const restricted = users.filter(
    (u) => u.status === "SUSPENDED" || u.status === "BANNED",
  ).length;
  const staff = users.filter(
    (u) => u.role === "ADMIN" || u.role === "MODERATOR",
  ).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Admin"
        title="Users"
        description="Search, inspect, and manage every account on the platform."
      />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total" value={formatNumber(users.length)} icon={UsersIcon} />
        <StatCard
          label="Active"
          value={formatNumber(active)}
          icon={UserRound}
          accent="success"
        />
        <StatCard
          label="Restricted"
          value={formatNumber(restricted)}
          icon={ShieldCheck}
          accent={restricted > 0 ? "warning" : "muted"}
        />
        <StatCard
          label="Staff"
          value={formatNumber(staff)}
          icon={ShieldCheck}
          accent="brand"
        />
      </section>

      <UsersTable users={users} />
    </div>
  );
}
