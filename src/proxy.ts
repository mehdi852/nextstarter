import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Proxy (Next.js 16's renamed Middleware) — runs on the Node.js runtime.
 *
 * Its ONLY job here is an **optimistic** pre-filter: it checks for the presence
 * of the Auth.js session cookie and bounces obviously-signed-out visitors away
 * from protected areas before the page renders. It intentionally does NOT:
 *   - decode/verify the JWT, call `auth()`, or touch the database (the proxy
 *     runs on every matched request, including prefetches — keep it cheap), or
 *   - make any role/permission decision.
 *
 * The authoritative authentication + authorization gate is the server-only DAL
 * (`src/lib/dal.ts`), which re-verifies role/status/ownership against the DB in
 * every page, Server Action, and Route Handler. A forged/expired cookie that
 * slips past this check is rejected there.
 *
 * It also forwards the request path as `x-pathname` so Server Components can
 * build accurate `callbackUrl`s (used by the DAL's sign-in redirect).
 */

/** Path prefixes that require a session. Kept in sync with the DAL gates. */
const PROTECTED_PREFIXES = ["/dashboard", "/admin", "/moderation"];

/**
 * Auth.js default cookie names (JWT strategy). The `__Secure-` prefixed variant
 * is used over HTTPS in production; the bare name is used in local dev.
 */
const SESSION_COOKIE_NAMES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
];

function hasSessionCookie(request: NextRequest): boolean {
  return SESSION_COOKIE_NAMES.some((name) => request.cookies.has(name));
}

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  // Forward the current path to the app (readable via `headers()`), so the DAL
  // and pages can construct correct callback URLs and canonical links.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  if (isProtectedPath(pathname) && !hasSessionCookie(request)) {
    const signInUrl = new URL("/sign-in", request.nextUrl);
    signInUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

/**
 * Run on everything EXCEPT API routes, Next internals, and static assets.
 * Auth logic must not sit in front of `/api` (route handlers gate themselves)
 * or block CSS/JS/images. Server Actions POST to their own page route, which
 * IS matched here — but the proxy only reads a cookie, so actions are unaffected
 * and still re-authorize inside the DAL.
 */
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|woff2?|ttf|map)$).*)",
  ],
};
