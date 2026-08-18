import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/layout/logo";
import { type BlogPost, formatPostDate } from "@/lib/blog";

/** Small initials avatar — no external image assets to host or optimize. */
function AuthorAvatar({ initials, className }: { initials: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300",
        className,
      )}
    >
      {initials}
    </span>
  );
}

function PostMeta({ post }: { post: BlogPost }) {
  return (
    <div className="flex items-center gap-3">
      <AuthorAvatar initials={post.author.initials} className="size-9" />
      <div className="text-sm">
        <p className="font-medium text-foreground">{post.author.name}</p>
        <p className="text-muted-foreground">
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
          <span aria-hidden="true"> · </span>
          {post.readingMinutes} min read
        </p>
      </div>
    </div>
  );
}

/** Decorative "cover" for the featured post — CSS only, hidden from a11y. */
function CardCover({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative isolate flex items-center justify-center overflow-hidden rounded-2xl border bg-brand-700 dark:bg-brand-800",
        className,
      )}
    >
      <div className="pointer-events-none absolute -top-16 left-1/2 size-72 -translate-x-1/2 rounded-full bg-brand-400/30 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.12)_1px,transparent_0)] [background-size:22px_22px]" />
      <div className="relative rounded-xl bg-white/10 px-5 py-4 backdrop-blur-sm ring-1 ring-white/15">
        <Logo showWordmark={false} size="lg" />
      </div>
    </div>
  );
}

const cardBase =
  "group relative flex flex-col rounded-2xl border bg-card shadow-sm outline-none transition-[box-shadow,border-color] hover:border-primary/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * A blog post preview card. The `featured` variant is a larger two-column
 * layout with a decorative cover; the default is a compact vertical card.
 */
export function BlogCard({
  post,
  featured = false,
  className,
}: {
  post: BlogPost;
  featured?: boolean;
  className?: string;
}) {
  if (featured) {
    return (
      <Link
        href={`/blog/${post.slug}`}
        className={cn(cardBase, "gap-8 p-6 hover:shadow-lg sm:p-8 lg:grid lg:grid-cols-2 lg:items-center", className)}
      >
        <CardCover className="mb-6 aspect-[16/10] w-full lg:order-2 lg:mb-0" />
        <div className="lg:order-1">
          <div className="flex items-center gap-3">
            <Badge variant="brand">{post.category}</Badge>
            <span className="eyebrow text-muted-foreground/70">Featured</span>
          </div>
          <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight text-balance transition-colors group-hover:text-primary sm:text-3xl">
            {post.title}
          </h3>
          <p className="mt-3 text-muted-foreground text-pretty">{post.excerpt}</p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <PostMeta post={post} />
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
              Read article
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link href={`/blog/${post.slug}`} className={cn(cardBase, "p-6", className)}>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Badge variant="brand">{post.category}</Badge>
        <span>{post.readingMinutes} min read</span>
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-balance transition-colors group-hover:text-primary">
        {post.title}
      </h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground text-pretty">
        {post.excerpt}
      </p>
      <div className="mt-6 flex items-center gap-3 border-t pt-4">
        <PostMeta post={post} />
      </div>
    </Link>
  );
}
