import type { MetadataRoute } from "next";

import { absoluteUrl, getSiteUrl, isIndexingEnabled } from "@/lib/seo";

/**
 * robots.txt. Respects the SEO indexability switch (see `isIndexingEnabled`):
 * non-production / preview deployments disallow all crawling so a staging copy
 * never gets indexed. Production allows public pages and blocks private app,
 * auth-token, and API surfaces.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isIndexingEnabled()) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard/",
          "/admin/",
          "/moderation/",
          "/api/",
          "/styleguide",
          "/invitations/",
          "/reset-password",
          "/verify-email",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: getSiteUrl(),
  };
}
