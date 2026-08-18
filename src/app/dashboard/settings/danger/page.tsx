import type { Metadata } from "next";
import { TriangleAlert } from "lucide-react";

import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { DeleteAccountCard } from "@/components/dashboard/delete-account-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Danger zone" };

export default async function DangerZonePage() {
  const user = await requireUser();
  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });

  return (
    <div className="space-y-6">
      <Alert variant="destructive" icon={<TriangleAlert />}>
        <AlertTitle>Proceed with caution</AlertTitle>
        <AlertDescription>
          Actions in this section are permanent and cannot be undone.
        </AlertDescription>
      </Alert>

      <DeleteAccountCard hasPassword={Boolean(dbUser?.passwordHash)} />
    </div>
  );
}
