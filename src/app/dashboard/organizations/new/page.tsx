import type { Metadata } from "next";

import { requireUser } from "@/lib/dal";
import { PageHeader } from "@/components/dashboard/page-header";
import { CreateOrgForm } from "@/components/organizations/create-org-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Create organization" };

export default async function NewOrganizationPage() {
  await requireUser();

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Teams"
        title="Create an organization"
        description="Give your team a home. You'll be its owner and can invite others right away."
      />
      <Card>
        <CardHeader>
          <CardTitle>Organization details</CardTitle>
          <CardDescription>
            You can change the name and slug later in settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateOrgForm />
        </CardContent>
      </Card>
    </div>
  );
}
