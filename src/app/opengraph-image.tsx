import { renderOgImage } from "@/lib/og";
import { siteConfig } from "@/lib/site";

// Branded default Open Graph image for the whole site (used by any route that
// doesn't provide its own opengraph-image). Statically generated at build time.
export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    eyebrow: siteConfig.name,
    title: siteConfig.tagline,
  });
}
