import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireOrgRole } from "@/lib/dal";
import { db } from "@/lib/db";
import { getOrganizationByHandle } from "@/lib/organizations";
import { canInOrg } from "@/lib/permissions";
import { OrgSettingsForm } from "@/components/organizations/org-settings-form";
import { OrgLogoUploader } from "@/components/organizations/org-logo-uploader";
import { OrgDangerZone } from "@/components/organizations/org-danger-zone";
import {
  TransferOwnershipDialog,
  type TransferCandidate,
} from "@/components/organizations/transfer-ownership-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Organization settings" };

export default async function OrganizationSettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const organization = await getOrganizationByHandle(slug);
  if (!organization) notFound();

  const { user, orgRole } = await requireOrgRole(organization.id);

  const canManageSettings = canInOrg(orgRole, "org.settings.manage");
  const canTransfer = canInOrg(orgRole, "org.transfer");
  const canDelete = canInOrg(orgRole, "org.delete");

  const candidates: TransferCandidate[] = canTransfer
    ? (
        await db.membership.findMany({
          where: { organizationId: organization.id, NOT: { userId: user.id } },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            user: { select: { name: true, email: true } },
          },
        })
      ).map((m) => ({
        membershipId: m.id,
        name: m.user.name,
        email: m.user.email,
      }))
    : [];

  return (
    <div className="space-y-6">
      {canManageSettings ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>General</CardTitle>
              <CardDescription>
                Update your organization&apos;s name and URL slug.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OrgSettingsForm
                organizationId={organization.id}
                defaultName={organization.name}
                defaultSlug={organization.slug}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Logo</CardTitle>
              <CardDescription>
                Shown across the dashboard and switcher.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OrgLogoUploader
                organizationId={organization.id}
                name={organization.name}
                image={organization.image}
              />
            </CardContent>
          </Card>
        </>
      ) : (
        <Alert>
          <AlertDescription>
            Only admins and owners can edit organization settings. You can still
            leave the organization below.
          </AlertDescription>
        </Alert>
      )}

      {canTransfer ? (
        <Card>
          <CardHeader>
            <CardTitle>Transfer ownership</CardTitle>
            <CardDescription>
              Hand this organization to another member. You&apos;ll become an admin.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TransferOwnershipDialog
              organizationId={organization.id}
              candidates={candidates}
            />
          </CardContent>
        </Card>
      ) : null}

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Danger zone
          </h2>
          <p className="text-sm text-muted-foreground">
            Irreversible actions for this organization.
          </p>
        </div>
        <OrgDangerZone
          organizationId={organization.id}
          slug={organization.slug}
          canDelete={canDelete}
        />
      </section>
    </div>
  );
}
