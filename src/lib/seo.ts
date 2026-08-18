import type { Metadata, Viewport } from "next";

import { siteConfig } from "@/lib/site";
import { env } from "@/lib/env";

/**
 * Centralized SEO / metadata helpers (Phase 16).
 *
 * `siteConfig` (src/lib/site.ts) stays the single source of brand identity; this
 * module turns it into Next.js `Metadata` and resolves the canonical origin from
 * the `NEXT_PUBLIC_APP_URL` env var (falling back to `siteConfig.url`). Import
 * from Server Components / route handlers only — it reads server env for the
 * indexability switch.
 */

/** Canonical site origin (no trailing slash) used for absolute URLs. */
export function getSiteUrl(): string {
  const raw = env.NEXT_PUBLIC_APP_URL || siteConfig.url;
  return raw.replace(/\/+$/, "");
}

/** Build an absolute URL for `path` against the canonical origin. */
export function absoluteUrl(path = "/"): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${suffix}`;
}

/**
 * Whether search engines should be allowed to index this deployment.
 *
 * "Default safe": an explicit `SITE_INDEXABLE` flag wins in both directions;
 * when unset, only a real production deployment is indexable — local dev and
 * preview environments (e.g. Vercel `VERCEL_ENV=preview`) are never indexed so a
 * staging copy can't accidentally outrank production or leak into search.
 */
export function isIndexingEnabled(): boolean {
  const flag = process.env.SITE_INDEXABLE?.trim().toLowerCase();
  if (flag === "true" || flag === "1") return true;
  if (flag === "false" || flag === "0") return false;
  return (
    process.env.NODE_ENV === "production" &&
    process.env.VERCEL_ENV !== "preview"
  );
}

/** Robots directives derived from {@link isIndexingEnabled}. */
export function robotsDirectives(forceNoIndex = false): Metadata["robots"] {
  if (forceNoIndex || !isIndexingEnabled()) {
    return { index: false, follow: false, nocache: true };
  }
  return {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  };
}

const DEFAULT_TITLE = `${siteConfig.name} — ${siteConfig.tagline}`;

/**
 * Root viewport (mounted in the root layout). `themeColor` tints the mobile
 * browser chrome to the brand paper/ink per OS scheme (matches the manifest);
 * the sensible viewport defaults keep pinch-zoom available for accessibility.
 */
export const defaultViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f3ef" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1611" },
  ],
};

/**
 * Root/default metadata for the app (mounted in the root layout). Sets
 * `metadataBase` so every relative OG/canonical URL in the app resolves
 * absolutely, a title template, and sensible Open Graph / Twitter defaults.
 */
export const defaultMetadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.legalName, url: getSiteUrl() }],
  creator: siteConfig.legalName,
  publisher: siteConfig.legalName,
  keywords: [
    "SaaS starter",
    "Next.js",
    "Next.js 16",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "Prisma",
    "Auth.js",
    "Stripe",
    "boilerplate",
  ],
  referrer: "origin-when-cross-origin",
  formatDetection: { email: false, address: false, telephone: false },
  // NOTE: no global `alternates.canonical` — it would be inherited by every
  // child route and canonicalize the whole site to "/". Canonicals are set
  // per-page via `createMetadata({ path })`.
  robots: robotsDirectives(),
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: DEFAULT_TITLE,
    description: siteConfig.description,
    url: getSiteUrl(),
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: siteConfig.description,
  },
};

/** Site-wide default social card — the statically generated root `opengraph-image`. */
const DEFAULT_OG_IMAGE = {
  url: absoluteUrl("/opengraph-image"),
  width: 1200,
  height: 630,
  alt: DEFAULT_TITLE,
};

export interface PageMetadataInput {
  /** Page title (goes through the `%s | Site` template). Omit for the default. */
  title?: string;
  description?: string;
  /** Path for the canonical URL + OG url (e.g. "/pricing"). */
  path?: string;
  /** Override the OG/Twitter image (defaults to the site card). */
  image?: string;
  /**
   * Set true for routes that ship their OWN co-located `opengraph-image` file
   * (e.g. blog posts). A page that declares `openGraph` stops inheriting a
   * PARENT segment's file-based image, so `createMetadata` injects the site
   * card by default; this opt-out lets the route's own file supply the card.
   */
  hasOwnOgImage?: boolean;
  /** Force this page out of the index regardless of the global switch. */
  noIndex?: boolean;
  /** Extra keywords appended to the defaults. */
  keywords?: string[];
  /** OG type — "website" (default) or "article" for blog posts. */
  type?: "website" | "article";
  /** Published time (ISO) for article OG. */
  publishedTime?: string;
}

/**
 * Compose per-page `Metadata` that inherits the root defaults but sets a
 * canonical URL + page-scoped Open Graph / Twitter fields. Prefer this in every
 * page/`generateMetadata` so canonical links and social cards stay consistent.
 */
export function createMetadata(input: PageMetadataInput = {}): Metadata {
  const { title, description, path = "/", image, hasOwnOgImage, noIndex, keywords, type } =
    input;
  const resolvedDescription = description ?? siteConfig.description;
  const url = absoluteUrl(path);

  // Resolve the social card: an explicit override wins; otherwise inject the
  // site default UNLESS this route ships its own co-located opengraph-image.
  const ogImages = image
    ? [{ url: image, width: 1200, height: 630, alt: title ?? DEFAULT_TITLE }]
    : hasOwnOgImage
      ? undefined
      : [DEFAULT_OG_IMAGE];
  const twitterImage = image ?? (hasOwnOgImage ? undefined : DEFAULT_OG_IMAGE.url);

  return {
    title,
    description: resolvedDescription,
    keywords,
    alternates: { canonical: path },
    robots: noIndex ? robotsDirectives(true) : undefined,
    openGraph: {
      type: type ?? "website",
      title: title ?? DEFAULT_TITLE,
      description: resolvedDescription,
      url,
      siteName: siteConfig.name,
      ...(ogImages ? { images: ogImages } : {}),
      ...(type === "article" && input.publishedTime
        ? { publishedTime: input.publishedTime }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: title ?? DEFAULT_TITLE,
      description: resolvedDescription,
      ...(twitterImage ? { images: [twitterImage] } : {}),
    },
  };
}
