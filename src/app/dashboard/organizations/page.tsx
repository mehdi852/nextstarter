import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Plus, Users } from "lucide-react";

import { requireUser } from "@/lib/dal";
import { getUserOrganizations } from "@/lib/organizations";
import { formatNumber } from "@/lib/utils";
import { orgRoleBadgeVariant, orgRoleLabel } from "@/lib/validations/organization";
import { PageHeader } from "@/components/dashboard/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Organizations" };

export default async function OrganizationsPage() {
  const user = await requireUser();
  const organizations = await getUserOrganizations(user.id);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Teams"
        title="Organizations"
        description="Workspaces you own or belong to. Switch the active one from the top bar."
        actions={
          <Button asChild>
            <Link href="/dashboard/organizations/new">
              <Plus /> Create organization
            </Link>
          </Button>
        }
      />

      {organizations.length === 0 ? (
        <EmptyState
          icon={<Building2 />}
          title="No organizations yet"
          description="Create an organization to invite teammates, share content, and manage roles together."
          action={
            <Button asChild>
              <Link href="/dashboard/organizations/new">
                <Plus /> Create organization
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {organizations.map((org) => (
            <Link
              key={org.id}
              href={`/dashboard/organizations/${org.slug}`}
              className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Card className="h-full transition-colors group-hover:border-brand-300 dark:group-hover:border-brand-500/40">
                <CardContent className="flex items-center gap-4 p-5">
                  <Avatar
                    size="lg"
                    src={org.image}
                    name={org.name}
                    className="rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-display text-base font-semibold text-foreground">
                        {org.name}
                      </p>
                      <Badge variant={orgRoleBadgeVariant(org.role)}>
                        {orgRoleLabel(org.role)}
                      </Badge>
                    </div>
                    <p className="truncate text-sm text-muted-foreground">
                      /{org.slug}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="size-3.5" />
                      {formatNumber(org.memberCount)}{" "}
                      {org.memberCount === 1 ? "member" : "members"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
