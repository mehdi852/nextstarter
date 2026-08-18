import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy (Phase 16).
 *
 * DECISION — report-friendly, static-compatible policy (no per-request nonce).
 * The app renders an inline no-flash `ThemeScript` (Phase 5) and Next.js emits
 * its own inline bootstrap/flight scripts. A nonce-based CSP would force EVERY
 * page into dynamic rendering (the nonce only exists at request time), which
 * would discard the static optimization of the marketing + legal site. So we
 * keep pages static and allow `'unsafe-inline'` for scripts/styles — the single
 * deliberate relaxation. Everything else is locked down: `default-src 'self'`,
 * `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`,
 * `form-action 'self'`, and a tight host allow-list for images/connections
 * (Supabase Storage + Google avatars + Stripe). No external script hosts beyond
 * Stripe are allowed, so injected `<script src=…>` is still blocked.
 *
 * A stricter nonce/`strict-dynamic` upgrade path is possible — flip it on if
 * you accept fully dynamic rendering.
 */
function contentSecurityPolicy(): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "form-action": ["'self'"],
    // 'unsafe-inline' → inline ThemeScript + Next inline runtime (see note above).
    // 'unsafe-eval' is dev-only (React refresh / error overlay use eval).
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(isDev ? ["'unsafe-eval'", "blob:"] : []),
      "https://js.stripe.com",
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      "https://*.googleusercontent.com",
      "https://*.supabase.co",
    ],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      ...(isDev ? ["ws:", "wss:"] : []),
      "https://*.supabase.co",
      "https://api.stripe.com",
    ],
    "frame-src": [
      "'self'",
      "https://js.stripe.com",
      "https://hooks.stripe.com",
      "https://checkout.stripe.com",
    ],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "media-src": ["'self'"],
  };

  return Object.entries(directives)
    .map(([key, values]) => `${key} ${values.join(" ")}`)
    .join("; ");
}

/**
 * Global security headers. HSTS, clickjacking (X-Frame-Options + CSP
 * frame-ancestors), MIME sniffing, referrer, and Permissions-Policy. Applied to
 * every response via `source: "/(.*)"`. `upgrade-insecure-requests` is
 * intentionally omitted so the app can be served/tested over http on localhost;
 * HSTS + the host's http→https redirect enforce TLS in production.
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework to attackers.
  poweredByHeader: false,
  experimental: {
    // Enables the `forbidden()` / `unauthorized()` auth-interrupt APIs and their
    // `forbidden.tsx` / `unauthorized.tsx` route conventions (used by the DAL).
    authInterrupts: true,
  },
  // Keep the Stripe SDK out of the bundle: it does dynamic `require`s (Node
  // crypto for webhook signature verification) that must run natively on the
  // server, not be traced/bundled by Turbopack.
  serverExternalPackages: ["stripe"],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  images: {
    // Allowlist remote hosts for next/image. Keep this tight — the optimizer
    // must never become an open proxy to arbitrary hosts.
    remotePatterns: [
      // Google account avatars (OAuth sign-in): lh3/lh4/lh5.googleusercontent.com
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
        pathname: "/**",
      },
      // Supabase Storage (avatars / attachments). Derived from
      // NEXT_PUBLIC_SUPABASE_URL at build time; until that env var is set the
      // placeholder below never matches, so images fail safe rather than leak.
      {
        protocol: "https",
        hostname: process.env.NEXT_PUBLIC_SUPABASE_URL
          ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
          : "<your-project-ref>.supabase.co",
        pathname: "/storage/v1/object/**",
      },
    ],
  },
};

export default nextConfig;
