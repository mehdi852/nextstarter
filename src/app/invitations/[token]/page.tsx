import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CircleCheckBig, TriangleAlert } from "lucide-react";

import { getCurrentUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";
import { orgRoleLabel } from "@/lib/validations/organization";
import {
  AcceptInvitation,
  SwitchAccountButton,
} from "@/components/organizations/accept-invitation";
import { Logo } from "@/components/layout/logo";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { InvitationStatus } from "@/generated/prisma/client";

export const metadata: Metadata = {
  title: "Organization invitation",
  robots: { index: false, follow: false },
};

/** Module-scope so the current-time read isn't flagged as impure-in-render. */
function isInvitationExpired(status: InvitationStatus, expiresAt: Date): boolean {
  return (
    status === InvitationStatus.EXPIRED || expiresAt.getTime() < Date.now()
  );
}

function InviteShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 bg-background px-4 py-12">
      <Link
        href="/"
        className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Logo />
      </Link>
      <div className="w-full max-w-md rounded-xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
        {children}
      </div>
    </main>
  );
}

function Notice({
  tone,
  title,
  description,
  children,
}: {
  tone: "error" | "success";
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-5 text-center">
      <div
        className={cn(
          "mx-auto flex size-12 items-center justify-center rounded-full [&_svg]:size-6",
          tone === "success"
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
            : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
        )}
      >
        {tone === "success" ? <CircleCheckBig /> : <TriangleAlert />}
      </div>
      <div className="space-y-1.5">
        <h1 className="font-display text-xl font-semibold text-foreground">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const invitation = await db.invitation.findUnique({
    where: { token },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      organization: {
        select: { id: true, name: true, slug: true, image: true },
      },
      invitedBy: { select: { name: true, email: true } },
    },
  });

  if (!invitation) {
    return (
      <InviteShell>
        <Notice
          tone="error"
          title="Invalid invitation"
          description="This invitation link is not valid. Ask an organization admin to send a new one."
        >
          <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline" }))}>
            Go to dashboard
          </Link>
        </Notice>
      </InviteShell>
    );
  }

  const callbackUrl = `/invitations/${token}`;
  const org = invitation.organization;
  const currentUser = await getCurrentUser();
  const isExpired = isInvitationExpired(
    invitation.status,
    invitation.expiresAt,
  );
  const emailMatches =
    currentUser?.email.toLowerCase() === invitation.email.toLowerCase();

  const alreadyMember = currentUser
    ? Boolean(
        await db.membership.findUnique({
          where: {
            userId_organizationId: {
              userId: currentUser.id,
              organizationId: org.id,
            },
          },
          select: { id: true },
        }),
      )
    : false;

  // Already joined.
  if (alreadyMember) {
    return (
      <InviteShell>
        <Notice
          tone="success"
          title={`You're a member of ${org.name}`}
          description="You already have access to this organization."
        >
          <Link
            href={`/dashboard/organizations/${org.slug}`}
            className={cn(buttonVariants())}
          >
            Open {org.name}
          </Link>
        </Notice>
      </InviteShell>
    );
  }

  if (invitation.status === InvitationStatus.ACCEPTED) {
    return (
      <InviteShell>
        <Notice
          tone="error"
          title="Already accepted"
          description="This invitation has already been used."
        >
          <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline" }))}>
            Go to dashboard
          </Link>
        </Notice>
      </InviteShell>
    );
  }

  if (invitation.status === InvitationStatus.REVOKED) {
    return (
      <InviteShell>
        <Notice
          tone="error"
          title="Invitation revoked"
          description="This invitation is no longer valid. Ask an organization admin to send a new one."
        />
      </InviteShell>
    );
  }

  if (isExpired) {
    return (
      <InviteShell>
        <Notice
          tone="error"
          title="Invitation expired"
          description="This invitation has expired. Ask an organization admin to send a new one."
        />
      </InviteShell>
    );
  }

  // PENDING & valid — render the org identity + the appropriate action.
  const inviterName =
    invitation.invitedBy?.name ?? invitation.invitedBy?.email ?? null;

  return (
    <InviteShell>
      <div className="space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Avatar size="xl" src={org.image} name={org.name} className="rounded-2xl" />
          <div className="space-y-1">
            <p className="eyebrow text-muted-foreground">You&apos;re invited</p>
            <h1 className="font-display text-xl font-semibold text-foreground">
              Join {org.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {inviterName ? `${inviterName} invited ` : "You've been invited "}
              <span className="font-medium text-foreground">{invitation.email}</span>{" "}
              to collaborate.
            </p>
          </div>
          <Badge variant="secondary">
            <Building2 /> {orgRoleLabel(invitation.role)}
          </Badge>
        </div>

        {!currentUser ? (
          <div className="space-y-2">
            <p className="text-center text-sm text-muted-foreground">
              Sign in or create an account with{" "}
              <span className="font-medium text-foreground">{invitation.email}</span>{" "}
              to accept.
            </p>
            <Link
              href={`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`}
              className={cn(buttonVariants(), "w-full")}
            >
              Sign in to accept
            </Link>
            <Link
              href={`/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}&email=${encodeURIComponent(invitation.email)}`}
              className={cn(buttonVariants({ variant: "outline" }), "w-full")}
            >
              Create an account
            </Link>
          </div>
        ) : emailMatches ? (
          <AcceptInvitation token={token} />
        ) : (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <p>
                This invitation is for{" "}
                <span className="font-medium">{invitation.email}</span>, but you&apos;re
                signed in as{" "}
                <span className="font-medium">{currentUser.email}</span>.
              </p>
            </div>
            <SwitchAccountButton callbackUrl={callbackUrl} />
          </div>
        )}
      </div>
    </InviteShell>
  );
}
