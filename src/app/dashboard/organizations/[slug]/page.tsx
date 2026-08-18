import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, FileText, Mail, Settings, Users } from "lucide-react";

import { requireOrgRole } from "@/lib/dal";
import { db } from "@/lib/db";
import { getOrganizationByHandle } from "@/lib/organizations";
import { formatNumber } from "@/lib/utils";
import { orgRoleLabel } from "@/lib/validations/organization";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InvitationStatus } from "@/generated/prisma/client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const organization = await getOrganizationByHandle(slug);
  return {
    title: organization?.name ?? "Organization",
    robots: { index: false, follow: false },
  };
}

export default async function OrganizationOverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const organization = await getOrganizationByHandle(slug);
  if (!organization) notFound();

  const { orgRole } = await requireOrgRole(organization.id);

  const [memberCount, pendingInvites, postCount, members] = await Promise.all([
    db.membership.count({ where: { organizationId: organization.id } }),
    db.invitation.count({
      where: {
        organizationId: organization.id,
        status: InvitationStatus.PENDING,
      },
    }),
    db.post.count({ where: { organizationId: organization.id } }),
    db.membership.findMany({
      where: { organizationId: organization.id },
      orderBy: { createdAt: "asc" },
      take: 6,
      select: {
        role: true,
        user: { select: { name: true, email: true, image: true } },
      },
    }),
  ]);

  const stats = [
    { label: "Members", value: formatNumber(memberCount), icon: Users },
    { label: "Pending invites", value: formatNumber(pendingInvites), icon: Mail },
    { label: "Posts", value: formatNumber(postCount), icon: FileText },
    { label: "Your role", value: orgRoleLabel(orgRole), icon: Settings },
  ];

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="gap-0">
            <CardContent className="flex items-center gap-3 p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-5">
                <Icon />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
                <p className="truncate text-lg font-semibold text-foreground">
                  {value}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle>Members</CardTitle>
              <CardDescription>People in this organization.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/dashboard/organizations/${organization.slug}/members`}>
                Manage <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="divide-y divide-border">
              {members.map((member) => {
                const displayName = member.user.name ?? member.user.email;
                return (
                  <li
                    key={member.user.email}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <Avatar size="sm" src={member.user.image} name={displayName} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {displayName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {member.user.email}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">
                      {orgRoleLabel(member.role)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick links</CardTitle>
            <CardDescription>Jump to organization tools.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 pt-0">
            <QuickLink
              href={`/dashboard/organizations/${organization.slug}/members`}
              label="Members & invitations"
              icon={Users}
            />
            <QuickLink
              href={`/dashboard/organizations/${organization.slug}/settings`}
              label="Organization settings"
              icon={Settings}
            />
            <QuickLink href="/dashboard/posts" label="Organization posts" icon={FileText} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function QuickLink({
  href,
  label,
  icon: Icon,
}: {
  href: string;
  label: string;
  icon: typeof Users;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
    >
      <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-4">
        <Icon />
      </span>
      <span className="flex-1">{label}</span>
      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
