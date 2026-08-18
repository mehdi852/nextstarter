import { Section, SectionHeading } from "@/components/marketing/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { BlogCard } from "@/components/marketing/blog-card";
import { getAllPosts, getFeaturedPost } from "@/lib/blog";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Blog",
  path: "/blog",
  description:
    "Notes from the NextStarter team on authentication, billing, design systems, and shipping SaaS products faster.",
});

export default function BlogIndexPage() {
  const featured = getFeaturedPost();
  const rest = getAllPosts().filter((post) => post.slug !== featured.slug);

  return (
    <>
      {/* --------------------------------------------------------------- Hero */}
      <Section className="pb-0 text-center md:pb-0">
        <SectionHeading
          as="h1"
          eyebrow="Blog"
          title="Notes from the NextStarter team"
          description="Field notes on the plumbing every SaaS needs — auth, billing, teams, and the design decisions in between."
        />
      </Section>

      {/* ---------------------------------------------------------- Post list */}
      <Section className="pt-14 md:pt-16">
        <BlogCard post={featured} featured />

        {rest.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((post) => (
              <BlogCard key={post.slug} post={post} />
            ))}
          </div>
        ) : null}
      </Section>

      {/* ----------------------------------------------------------------- CTA */}
      <CtaBand
        title="Stop reading, start shipping"
        description="Everything we write about is already built into the starter. Create your workspace free and see for yourself."
        primary={{ label: "Get started free", href: "/sign-up" }}
        secondary={{ label: "View pricing", href: "/pricing" }}
      />
    </>
  );
}
