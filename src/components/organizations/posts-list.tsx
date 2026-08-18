"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { EyeOff, Flag, Trash2 } from "lucide-react";

import { formatDate } from "@/lib/utils";
import { deletePostAction } from "@/app/dashboard/posts/actions";
import { ReportDialog } from "@/components/moderation/report-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export type PostListItem = {
  id: string;
  title: string;
  content: string | null;
  authorName: string;
  createdAt: string | Date;
  /** PostStatus value. */
  status: string;
  /** Authored by the current viewer. */
  isOwn: boolean;
  canDelete: boolean;
  /** Viewer is a moderator/admin (may see hidden content + never reports). */
  canModerate: boolean;
  /** Viewer already has an OPEN report on this post. */
  alreadyReported: boolean;
};

export function PostsList({ posts }: { posts: PostListItem[] }) {
  return (
    <ul className="divide-y divide-border">
      {posts.map((post) => (
        <PostRow key={post.id} post={post} />
      ))}
    </ul>
  );
}

function PostRow({ post }: { post: PostListItem }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const hidden = post.status === "HIDDEN";
  const removed = post.status === "REMOVED";
  // Only the author and moderators can see hidden content; everyone else sees a
  // placeholder (not a 404).
  const privileged = post.isOwn || post.canModerate;
  const showPlaceholder = hidden && !privileged;

  const canReport =
    !post.isOwn && !post.canModerate && !hidden && !removed;

  const remove = () => {
    startTransition(async () => {
      const result = await deletePostAction(post.id);
      if (result.ok) {
        toast.success(result.message ?? "Post deleted.");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not delete post.");
      }
    });
  };

  return (
    <li className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        {showPlaceholder ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <EyeOff className="size-4 shrink-0" />
            <span>This content has been hidden by a moderator.</span>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium text-foreground">{post.title}</p>
              {hidden ? <Badge variant="warning">Hidden</Badge> : null}
            </div>
            {post.content ? (
              <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                {post.content}
              </p>
            ) : null}
            {hidden && privileged ? (
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                Hidden by moderation
                {post.isOwn
                  ? " — only you and moderators can see it."
                  : " — visible to you as a moderator."}
              </p>
            ) : null}
          </>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {post.authorName} · {formatDate(post.createdAt)}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {canReport ? (
          post.alreadyReported ? (
            <Badge variant="outline" className="gap-1 text-muted-foreground">
              <Flag className="size-3" /> Reported
            </Badge>
          ) : (
            <ReportDialog postId={post.id} postTitle={post.title} />
          )
        ) : null}
        {post.canDelete ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${post.title}`}
            onClick={remove}
            loading={pending}
          >
            <Trash2 />
          </Button>
        ) : null}
      </div>
    </li>
  );
}
