import type { Metadata } from "next";

import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { ChangeEmailForm } from "@/components/dashboard/change-email-form";
import { ChangePasswordForm } from "@/components/dashboard/change-password-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Account" };

export default async function AccountSettingsPage() {
  const user = await requireUser();
  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  const hasPassword = Boolean(dbUser?.passwordHash);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Email address</CardTitle>
          <CardDescription>
            Changing your email requires verifying the new address.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangeEmailForm
            currentEmail={user.email}
            emailVerified={user.emailVerified}
            hasPassword={hasPassword}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{hasPassword ? "Password" : "Set a password"}</CardTitle>
          <CardDescription>
            {hasPassword
              ? "Change your password. This signs out your other devices."
              : "You signed up with Google. Set a password to also sign in with email."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm hasPassword={hasPassword} />
        </CardContent>
      </Card>
    </div>
  );
}
