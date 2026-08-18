import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Container, Section } from "@/components/marketing/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { BlogCard } from "@/components/marketing/blog-card";
import { PostBody } from "@/components/marketing/post-body";
import {
  formatPostDate,
  getAllPosts,
  getPostBySlug,
  getRelatedPosts,
} from "@/lib/blog";
import { createMetadata } from "@/lib/seo";

/** Prerender every post at build time; unknown slugs 404. */
export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  return createMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    type: "article",
    publishedTime: post.date,
    keywords: [post.category, "blog"],
    // Blog posts ship a per-post co-located `opengraph-image` — use it, not the
    // site default card.
    hasOwnOgImage: true,
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const related = getRelatedPosts(post.slug, 2);

  return (
    <article>
      {/* ------------------------------------------------------------- Header */}
      <Section containerSize="prose" className="pb-0 md:pb-0">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All posts
        </Link>

        <div className="mt-8">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <Badge variant="brand">{post.category}</Badge>
            <span>{post.readingMinutes} min read</span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold leading-[1.12] tracking-tight text-balance sm:text-4xl">
            {post.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground text-pretty">
            {post.excerpt}
          </p>
          <div className="mt-6 flex items-center gap-3 border-t pt-6">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
            >
              {post.author.initials}
            </span>
            <div className="text-sm">
              <p className="font-medium text-foreground">{post.author.name}</p>
              <p className="text-muted-foreground">
                {post.author.role}
                <span aria-hidden="true"> · </span>
                <time dateTime={post.date}>{formatPostDate(post.date)}</time>
              </p>
            </div>
          </div>
        </div>
      </Section>

      {/* --------------------------------------------------------------- Body */}
      <Container size="prose" className="pt-10 pb-16">
        <PostBody blocks={post.content} />

        {/* Author bio */}
        <div className="mt-14 flex items-start gap-4 rounded-2xl border bg-muted/30 p-6">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
          >
            {post.author.initials}
          </span>
          <div>
            <p className="font-medium">
              {post.author.name}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {post.author.role}
              </span>
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground text-pretty">
              Part of the team building NextStarter — the production-shaped SaaS
              starter that ships the plumbing so you can build the product.
            </p>
          </div>
        </div>
      </Container>

      {/* ------------------------------------------------------- Keep reading */}
      {related.length > 0 ? (
        <Section className="bg-muted/30 py-16 md:py-20">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Keep reading
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {related.map((item) => (
              <BlogCard key={item.slug} post={item} />
            ))}
          </div>
        </Section>
      ) : null}

      {/* ----------------------------------------------------------------- CTA */}
      <CtaBand
        title="Build on top of all of this"
        description="Everything we write about is already in the starter. Start free and skip straight to the interesting part."
        primary={{ label: "Get started free", href: "/sign-up" }}
        secondary={{ label: "Read more posts", href: "/blog" }}
      />
    </article>
  );
}
