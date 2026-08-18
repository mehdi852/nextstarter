import type { Metadata } from "next";
import { Building2, FileText, UserRound } from "lucide-react";

import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { getActiveOrganization } from "@/lib/organizations";
import { openReportedPostIds } from "@/lib/moderation";
import { can, canInOrg } from "@/lib/permissions";
import { PageHeader } from "@/components/dashboard/page-header";
import { PostComposer } from "@/components/organizations/post-composer";
import { PostsList, type PostListItem } from "@/components/organizations/posts-list";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Posts" };

export default async function PostsPage() {
  const user = await requireUser();
  const active = await getActiveOrganization();

  const contextLabel = active ? active.name : "your personal account";
  const canManageOrgContent = active
    ? canInOrg(active.role, "org.content.manage")
    : false;
  // Moderators/admins may see hidden content in place (and never report).
  const viewerCanModerate = can(user, "moderation.access");

  const rows = await db.post.findMany({
    where: active
      ? { organizationId: active.id }
      : { authorId: user.id, organizationId: null },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      content: true,
      status: true,
      authorId: true,
      createdAt: true,
      author: { select: { name: true, email: true } },
    },
  });

  // Which of the *other* users' posts the viewer has already reported (open).
  const reportedSet = await openReportedPostIds(
    rows.filter((p) => p.authorId !== user.id).map((p) => p.id),
    user.id,
  );

  const posts: PostListItem[] = rows.map((post) => ({
    id: post.id,
    title: post.title,
    content: post.content,
    authorName: post.author.name ?? post.author.email,
    createdAt: post.createdAt,
    status: post.status,
    isOwn: post.authorId === user.id,
    canDelete: active
      ? post.authorId === user.id || canManageOrgContent
      : post.authorId === user.id,
    canModerate: viewerCanModerate,
    alreadyReported: reportedSet.has(post.id),
  }));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Content"
        title="Posts"
        description="Example content scoped to your current context. Switch organizations from the top bar to change where posts are created and shown."
        actions={
          <Badge variant={active ? "brand" : "secondary"}>
            {active ? <Building2 /> : <UserRound />}
            {active ? active.name : "Personal"}
          </Badge>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>New post</CardTitle>
          <CardDescription>
            This post will be created in {contextLabel}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PostComposer contextLabel={contextLabel} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{active ? `${active.name} posts` : "Personal posts"}</CardTitle>
          <CardDescription>
            {active
              ? "Posts shared with everyone in this organization."
              : "Posts visible only to you."}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {posts.length === 0 ? (
            <EmptyState
              icon={<FileText />}
              title="No posts yet"
              description={`Create your first post in ${contextLabel}.`}
            />
          ) : (
            <PostsList posts={posts} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
