import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";

import { requireOrgRole } from "@/lib/dal";
import { getOrganizationByHandle } from "@/lib/organizations";
import { orgRoleBadgeVariant, orgRoleLabel } from "@/lib/validations/organization";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { OrgSubNav } from "@/components/organizations/org-sub-nav";

/**
 * Organization shell — gated by the DAL. `requireOrgRole()` re-reads live
 * membership from the DB (never the token), 403-ing non-members. Renders the org
 * header + section tabs; each child page re-loads the org (cached) for its data.
 */
export default async function OrganizationLayout({
  params,
  children,
}: {
  params: Promise<{ slug: string }>;
  children: React.ReactNode;
}) {
  const { slug } = await params;
  const organization = await getOrganizationByHandle(slug);
  if (!organization) notFound();

  // Canonicalize: if the org was reached via its id (or a stale slug), redirect
  // to the current slug URL, preserving the sub-path (members/settings/billing).
  if (organization.slug !== slug) {
    const requestPath = (await headers()).get("x-pathname");
    const target =
      requestPath && requestPath.includes(`/organizations/${slug}`)
        ? requestPath.replace(
            `/organizations/${slug}`,
            `/organizations/${organization.slug}`,
          )
        : `/dashboard/organizations/${organization.slug}`;
    redirect(target);
  }

  const { orgRole } = await requireOrgRole(organization.id);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-4">
        <Avatar
          size="lg"
          src={organization.image}
          name={organization.name}
          className="rounded-xl"
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate font-display text-2xl font-semibold tracking-tight text-foreground">
              {organization.name}
            </h1>
            <Badge variant={orgRoleBadgeVariant(orgRole)}>
              {orgRoleLabel(orgRole)}
            </Badge>
          </div>
          <p className="truncate text-sm text-muted-foreground">/{organization.slug}</p>
        </div>
      </div>

      <OrgSubNav slug={organization.slug} />

      <div className="pt-2">{children}</div>
    </div>
  );
}
