/**
 * Blog content — a small, typed, in-repo content module.
 *
 * Phase 6 ships the blog as structured content (no `@next/mdx` dependency and no
 * custom webpack config, per project rules). Each post's body is an array of
 * typed {@link BlogBlock}s rendered by `PostBody` through the shared `Prose`
 * component. That keeps the data serialisable and framework-agnostic while
 * leaving an obvious seam to swap in MDX later: replace `content` with a compiled
 * MDX source and point `PostBody` at it — the routes, cards, and metadata stay.
 *
 * This module is intentionally free of any server-only or React imports so it
 * can be consumed by Server Components, `generateStaticParams`, and
 * `generateMetadata` alike.
 */

/** A single block of long-form post content. */
export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "code"; code: string; lang?: string };

export type BlogAuthor = {
  name: string;
  role: string;
  /** Fallback initials for the avatar (no external images to host). */
  initials: string;
};

export type BlogPost = {
  slug: string;
  title: string;
  /** One-line summary — shown on cards and used as the meta description. */
  excerpt: string;
  category: string;
  /** ISO `yyyy-mm-dd`. */
  date: string;
  readingMinutes: number;
  author: BlogAuthor;
  /** The single post rendered large at the top of the index. */
  featured?: boolean;
  content: BlogBlock[];
};

const AUTHORS = {
  maya: { name: "Maya Okonkwo", role: "Founder", initials: "MO" },
  devan: { name: "Devan Reyes", role: "Engineering", initials: "DR" },
  lena: { name: "Lena Fischer", role: "Design", initials: "LF" },
} satisfies Record<string, BlogAuthor>;

/**
 * Posts, newest first is enforced by {@link getAllPosts}. Content is deliberately
 * evergreen and product-shaped so the starter reads like a real project.
 */
export const POSTS: BlogPost[] = [
  {
    slug: "introducing-nextstarter",
    title: "Introducing NextStarter: ship the product, not the plumbing",
    excerpt:
      "Why we built a production-shaped SaaS starter, and what you get out of the box on day one.",
    category: "Announcements",
    date: "2026-06-24",
    readingMinutes: 5,
    author: AUTHORS.maya,
    featured: true,
    content: [
      {
        type: "p",
        text: "Every SaaS begins the same way. Before you write a single line of the thing that makes your product yours, you write a login form. Then password resets. Then a billing integration, an admin panel, an invitation flow, and a dozen permission checks you hope you got right. Weeks disappear into work that every product needs and no customer ever sees.",
      },
      {
        type: "p",
        text: "NextStarter is our answer to that. It is a complete, opinionated foundation for a modern SaaS: authentication, billing, teams, admin, moderation, transactional email, and a hand-built design system — wired together, typed end to end, and ready to build on.",
      },
      { type: "h2", text: "What comes in the box" },
      {
        type: "ul",
        items: [
          "Email/password and Google sign-in with verification and password reset",
          "A server-only data access layer that re-checks role, status, and ownership on every request",
          "Stripe checkout, the customer portal, and webhook-synced subscriptions for people and teams",
          "Multi-tenant organizations with invitations and roles",
          "A gated admin panel, a moderation queue, and a full audit trail",
          "Branded transactional email you can preview locally",
        ],
      },
      { type: "h2", text: "Built on boring, proven choices" },
      {
        type: "p",
        text: "The stack is deliberately unremarkable, because unremarkable is what ships: the Next.js App Router, React, a typed Postgres schema through Prisma, and Tailwind. No exotic dependencies, no framework you will have to learn twice.",
      },
      {
        type: "quote",
        text: "The goal was simple — make the first commit on a new product a feature, not a login form.",
      },
      {
        type: "p",
        text: "Everything is a starting point, not a cage. Swap the tokens, rename the models, delete what you do not need. The parts that are tedious to get right are done; the parts that are yours are waiting.",
      },
    ],
  },
  {
    slug: "authentication-and-access-control",
    title: "Authentication and access control, done properly",
    excerpt:
      "How NextStarter layers an optimistic proxy over a server-only data access layer so the real gate always runs on the server.",
    category: "Engineering",
    date: "2026-06-10",
    readingMinutes: 7,
    author: AUTHORS.devan,
    content: [
      {
        type: "p",
        text: "Access control is where starters usually cut corners. A quick check in the client, a token trusted a little too much, and suddenly a forged cookie is walking through the front door. We took a layered approach that is fast in the common case and safe in the worst one.",
      },
      { type: "h2", text: "Two layers, different jobs" },
      {
        type: "p",
        text: "The first layer is an optimistic proxy. It looks only at whether a session cookie is present and redirects signed-out visitors away from protected areas before a page ever renders. It never touches the database and never trusts the cookie's contents — its only job is a fast, cheap redirect.",
      },
      {
        type: "p",
        text: "The second layer is the one that actually decides. A server-only data access layer re-reads the user's role and status — and, for team routes, their live membership — straight from the database on every request. The token is a hint; the database is the truth.",
      },
      {
        type: "code",
        lang: "ts",
        code: "// Every protected page runs through the DAL, never the token alone.\nconst user = await requireUser();\nawait requireOwnership(post.authorId, { allowRoles: [\"ADMIN\"] });",
      },
      { type: "h2", text: "Why re-check on every request" },
      {
        type: "p",
        text: "JWT claims are set at sign-in and go stale the moment anything changes. Suspend an abusive account and you do not want to wait for their token to expire before the ban takes effect. Because the data access layer reads the database, a status change is enforced on the very next request.",
      },
      {
        type: "ul",
        items: [
          "Banned and deleted users never hold a session, even with a valid token",
          "Suspended users keep a session but are denied gated actions",
          "Platform admins are resolved by role, not by bypassing membership",
        ],
      },
      {
        type: "quote",
        text: "Treat the proxy as an optimization and the data access layer as the law. A forged cookie passes the proxy and is rejected the instant real code runs.",
      },
      {
        type: "p",
        text: "The same helpers guard Server Actions. Because a proxy cannot protect an action, every mutation re-verifies the caller and checks ownership before it writes. It is a little more typing and a lot less worrying.",
      },
    ],
  },
  {
    slug: "billing-with-stripe-without-the-headache",
    title: "Billing with Stripe, without the headache",
    excerpt:
      "A shared plan config, idempotent webhooks, and one checkout seam that works for both personal and team accounts.",
    category: "Product",
    date: "2026-05-28",
    readingMinutes: 6,
    author: AUTHORS.devan,
    content: [
      {
        type: "p",
        text: "Billing is easy to demo and hard to get right. Prices drift out of sync with code, webhooks arrive twice, and a subscription that should be active shows as canceled. We designed the billing layer around one idea: a single source of truth that both the marketing site and the server share.",
      },
      { type: "h2", text: "One plan config, many consumers" },
      {
        type: "p",
        text: "Plans live in a single framework-agnostic module. The pricing page renders its cards from that config; the checkout action reads the same config to resolve a Stripe price; the webhook handler maps events back onto the same plan identifiers. Change a price in one place and the whole system agrees.",
      },
      {
        type: "code",
        lang: "ts",
        code: "// The pricing UI and the checkout action read the same source.\nconst priceId = stripePriceId(plan, cycle);\n// -> resolves the env-configured Stripe price for (plan, interval)",
      },
      { type: "h2", text: "Webhooks you can trust" },
      {
        type: "p",
        text: "Stripe promises at-least-once delivery, which means you will eventually see the same event twice. Each event is recorded before it is processed, so a duplicate is a no-op rather than a double charge or a corrupted subscription row.",
      },
      {
        type: "ul",
        items: [
          "Checkout, subscription lifecycle, and invoice events are handled explicitly",
          "Subscription state is persisted with an idempotency guard on the event id",
          "A customer is ensured per user and per organization, so team billing just works",
        ],
      },
      {
        type: "p",
        text: "The result is a billing surface you can reason about. The pricing page you see today is already wired to the checkout seam — when a paid plan is selected we route the intent to sign-up or straight to checkout, and the subscription that comes back is the same one the admin panel reports on.",
      },
    ],
  },
  {
    slug: "warm-ink-and-iris-design-system",
    title: "Warm ink and iris: a design system with a point of view",
    excerpt:
      "Notes on building a hand-made Tailwind design system that reads as intentional instead of templated.",
    category: "Design",
    date: "2026-05-12",
    readingMinutes: 5,
    author: AUTHORS.lena,
    content: [
      {
        type: "p",
        text: "Most starters look like starters. Cool grey neutrals, a blue you have seen a thousand times, and components lifted wholesale from a library. We wanted NextStarter to feel like a considered product from the first screen, so the design system was built by hand with a small set of deliberate choices.",
      },
      { type: "h2", text: "Warm neutrals, not cold slate" },
      {
        type: "p",
        text: "The neutrals are warm — paper and ink rather than steel. It is a subtle shift, but it makes the whole interface feel a little more human and a little less like a dashboard template. Against that warm ground, a single electric iris accent does the interactive work: primary actions, links, focus, active navigation.",
      },
      {
        type: "quote",
        text: "Restraint is the whole trick. One confident accent, used sparingly, reads as intent. The same accent everywhere reads as noise.",
      },
      { type: "h2", text: "A signature you can point at" },
      {
        type: "ul",
        items: [
          "Small, tracked, monospaced eyebrow labels that open a section",
          "A display typeface for headings paired with a clean sans for the interface",
          "One consistent focus ring, in the iris accent, on every interactive element",
          "Warm-tinted, layered shadows instead of flat grey boxes",
        ],
      },
      { type: "h2", text: "Tokens all the way down" },
      {
        type: "p",
        text: "Every color, radius, and shadow is a token. Light and dark are the same components reading different variables, so a rebrand is a change to a handful of values rather than a rewrite. The system ships with a hidden style guide that renders every component in both themes, which is how we keep it honest.",
      },
      {
        type: "p",
        text: "None of this is exotic. It is Tailwind, a coherent set of tokens, and the discipline to use them. But the difference between a product that looks templated and one that looks intentional usually comes down to exactly these small, consistent decisions.",
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const byNewest = (a: BlogPost, b: BlogPost) => (a.date < b.date ? 1 : -1);

/** All posts, newest first. */
export function getAllPosts(): BlogPost[] {
  return [...POSTS].sort(byNewest);
}

/** The post flagged `featured`, falling back to the most recent. */
export function getFeaturedPost(): BlogPost {
  const posts = getAllPosts();
  return posts.find((p) => p.featured) ?? posts[0];
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return POSTS.find((p) => p.slug === slug);
}

/** Up to `count` other posts, newest first — used for "keep reading". */
export function getRelatedPosts(slug: string, count = 2): BlogPost[] {
  return getAllPosts()
    .filter((p) => p.slug !== slug)
    .slice(0, count);
}

/** Human-friendly post date, e.g. "June 24, 2026". */
export function formatPostDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}
