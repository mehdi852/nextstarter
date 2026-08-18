import type { Metadata } from "next";
import { KeyRound, MonitorSmartphone } from "lucide-react";

import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { SignOutEverywhere } from "@/components/dashboard/sign-out-everywhere";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Security" };

function providerLabel(provider: string): string {
  return provider.charAt(0).toUpperCase() + provider.slice(1);
}

export default async function SecuritySettingsPage() {
  const user = await requireUser();
  const [accounts, dbUser] = await Promise.all([
    db.account.findMany({
      where: { userId: user.id },
      select: { provider: true },
    }),
    db.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true },
    }),
  ]);

  const methods: Array<{ key: string; label: string; hint: string }> = [
    ...(dbUser?.passwordHash
      ? [
          {
            key: "credentials",
            label: "Email & password",
            hint: "Sign in with your email address.",
          },
        ]
      : []),
    ...accounts.map((a) => ({
      key: a.provider,
      label: providerLabel(a.provider),
      hint: "Connected social sign-in.",
    })),
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Sign-in methods</CardTitle>
          <CardDescription>
            The ways you can access your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <ul className="divide-y divide-border">
            {methods.map((method) => (
              <li
                key={method.key}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4.5">
                  <KeyRound />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {method.label}
                  </p>
                  <p className="text-xs text-muted-foreground">{method.hint}</p>
                </div>
                <Badge variant="success">Active</Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>
            Manage where you&apos;re signed in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-0">
          <div className="flex items-start gap-3 rounded-lg border bg-muted/40 p-4">
            <MonitorSmartphone className="size-5 shrink-0 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              This app uses stateless (JWT) sessions, so individual devices
              aren&apos;t tracked. Signing out everywhere immediately invalidates{" "}
              <span className="font-medium text-foreground">
                every existing session
              </span>{" "}
              across all your devices, including this one.
            </p>
          </div>
          <SignOutEverywhere />
        </CardContent>
      </Card>
    </div>
  );
}
