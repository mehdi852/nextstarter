import { ImageResponse } from "next/og";

import { siteConfig } from "@/lib/site";

/**
 * Shared Open Graph image renderer (Phase 16) used by the app's `opengraph-image`
 * routes. Built with `next/og` `ImageResponse` (Satori) — flexbox + a subset of
 * CSS only, no external asset fetches. Uses the system default font and the
 * "Warm ink & iris" brand palette (hex conversions of the app's OKLCH tokens) so
 * every social card reads as one system without shipping a font file.
 */

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const brand = {
  paper: "#f4f3ef",
  paperEdge: "#eae8e1",
  ink: "#1b1611",
  mutedInk: "#6a6459",
  iris: "#6459e5",
  irisSoft: "#8b83ee",
};

export interface OgImageOptions {
  /** Large headline (page/post title). */
  title: string;
  /** Small tracked label above the title (e.g. "Blog", "Pricing"). */
  eyebrow?: string;
  /** Small line at the bottom (defaults to the site domain). */
  footer?: string;
}

/** Render a branded 1200×630 OG image as an `ImageResponse`. */
export function renderOgImage({
  title,
  eyebrow,
  footer,
}: OgImageOptions): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "80px",
          backgroundColor: brand.paper,
          backgroundImage: `radial-gradient(circle at 88% 8%, ${brand.irisSoft}22, transparent 45%), radial-gradient(circle at 6% 96%, ${brand.iris}18, transparent 40%)`,
          fontFamily: "sans-serif",
        }}
      >
        {/* Wordmark */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              backgroundColor: brand.iris,
              marginRight: "20px",
            }}
          >
            <svg width="34" height="34" viewBox="0 0 32 32" fill="none">
              <path
                d="M16 4 L18.7 13.3 L28 16 L18.7 18.7 L16 28 L13.3 18.7 L4 16 L13.3 13.3 Z"
                fill="#ffffff"
              />
            </svg>
          </div>
          <div
            style={{
              fontSize: "34px",
              fontWeight: 700,
              color: brand.ink,
              letterSpacing: "-0.02em",
            }}
          >
            {siteConfig.name}
          </div>
        </div>

        {/* Title block */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: "1000px" }}>
          {eyebrow ? (
            <div
              style={{
                display: "flex",
                fontSize: "24px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.14em",
                color: brand.iris,
                marginBottom: "24px",
              }}
            >
              {eyebrow}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              fontSize: title.length > 60 ? "62px" : "76px",
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              color: brand.ink,
            }}
          >
            {title}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `2px solid ${brand.paperEdge}`,
            paddingTop: "28px",
          }}
        >
          <div style={{ display: "flex", fontSize: "26px", color: brand.mutedInk }}>
            {footer ?? siteConfig.domain}
          </div>
          <div style={{ display: "flex", fontSize: "26px", color: brand.mutedInk }}>
            {siteConfig.tagline}
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
