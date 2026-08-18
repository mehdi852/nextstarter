/**
 * Email brand tokens — the "Warm ink & iris" design system, translated for email.
 *
 * Email clients cannot use the app's `oklch()` tokens, custom-font @font-face, or
 * Tailwind classes reliably, so these are EMAIL-SAFE hex values converted from the
 * canonical `src/app/globals.css` tokens, plus resilient system-font stacks that
 * merely *nod* to the brand fonts (unknown families are ignored by mail clients
 * and degrade gracefully to the system fallback).
 *
 * This file is intentionally JSX-free and uses named exports only, so the
 * react-email preview (`email dev`) does NOT list it as a renderable template
 * (its scanner only picks up `.js/.tsx/.jsx` files with a default export).
 *
 * `siteConfig` is the single source of truth for company identity — reused here
 * exactly as the marketing/legal pages and app metadata use it.
 */
import { formattedAddress, siteConfig } from "@/lib/site";

/** Email-safe palette (hex), derived from the app's OKLCH design tokens. */
export const palette = {
  /** Electric iris — primary brand accent (buttons, links, logo tile). */
  iris: "#6459e5",
  irisStrong: "#5348d6",
  /** Warm near-black ink — headings & body copy. */
  ink: "#1b1611",
  /** Muted warm grey — secondary/footer text. */
  mutedInk: "#69645d",
  faintInk: "#8c877f",
  /** Warm paper — the outer email background. */
  paper: "#f4f3ef",
  /** Card surface. */
  card: "#ffffff",
  /** Subtle neutral panel (quoted content, detail tables). */
  panel: "#f7f6f2",
  /** Hairline borders. */
  border: "#e6e4df",
  borderStrong: "#dcdad4",

  /** Soft iris highlight surface + its ink. */
  irisTint: "#eeedfb",
  irisTintBorder: "#dcd9f7",
  irisInk: "#3a3480",

  /** Success (receipts / paid). */
  success: "#199e6e",
  successTint: "#e7f6ef",
  successBorder: "#bfe6d4",
  successInk: "#0f6a4a",

  /** Danger (payment failed / destructive). */
  danger: "#d92b32",
  dangerTint: "#fdecec",
  dangerBorder: "#f5c8ca",
  dangerInk: "#a41f24",

  /** Warning. */
  warning: "#e6a732",
  warningTint: "#fdf4e3",
  warningBorder: "#f1dca7",
  warningInk: "#7a5410",

  white: "#ffffff",
} as const;

/** Font stacks. Brand fonts lead; robust system fallbacks follow. */
export const fonts = {
  sans: 'Geist, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  display:
    '"Bricolage Grotesque", Geist, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  mono: '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
} as const;

/**
 * Company identity for email chrome (header wordmark + footer), sourced from the
 * app-wide `siteConfig`. Footer links point at the canonical marketing URL (the
 * real domain in production), not localhost — emails are read anywhere.
 */
export const emailSite = {
  name: siteConfig.name,
  legalName: siteConfig.legalName,
  tagline: siteConfig.tagline,
  url: siteConfig.url,
  supportEmail: siteConfig.supportEmail,
  address: formattedAddress(),
  homeUrl: siteConfig.url,
  privacyUrl: `${siteConfig.url}/privacy`,
  termsUrl: `${siteConfig.url}/terms`,
  contactUrl: `${siteConfig.url}/contact`,
  /** Where recipients manage which emails they receive (Phase 8 settings). */
  preferencesUrl: `${siteConfig.url}/dashboard/settings/notifications`,
} as const;
