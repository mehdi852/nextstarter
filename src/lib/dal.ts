import "server-only";

import { cache } from "react";
import { forbidden, redirect, unauthorized } from "next/navigation";
import { headers } from "next/headers";

import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import {
  can,
  canInOrg,
  hasOrgRole,
  hasPlatformRole,
  isBlockedStatus,
  type OrgPermission,
  type Permission,
  type ResourceRef,
} from "@/lib/permissions";
import { OrgRole, PlatformRole, UserStatus } from "@/generated/prisma/client";

/**
 * Data Access Layer (server-only) — the PRIMARY authorization gate.
 *
 * Auth.js writes role/status/active-org into the JWT **only at sign-in** (and on
 * an explicit `update()`), so those claims are optimistic and can go stale
 * (e.g. an admin bans a user mid-session). Every function here therefore
 * re-reads the authoritative `role`/`status` — and, for org checks, the live
 * `Membership` — from the database. React `cache()` dedupes those reads within a
 * single request/render pass.
 *
 * Usage:
 *  - Reads (non-throwing):        `getCurrentUser()`, `getOrgMembership(orgId)`
 *  - Page/action gates (throwing):
 *      `requireUser()`            → redirect to /sign-in when signed out
 *      `verifySession()`          → 401 (`unauthorized()`) when signed out
 *      `requireRole(role)`        → 403 (`forbidden()`) when under-privileged
 *      `requireOrgRole(id, role)` → 403 when not a member / under-privileged
 *      `requirePermission(perm)`  → permission-map gate
 *      `requireOwnership(ownerId)`→ IDOR guard for mutating Server Actions
 *
 * NEVER trust the client: call a gate as close to the data/mutation as possible.
 */

/** Safe, DB-verified view of the signed-in user (a DTO — no password hash etc.). */
export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: PlatformRole;
  status: UserStatus;
  emailVerified: boolean;
  stripeCustomerId: string | null;
  /** Currently selected org from the JWT (optimistic — not an authZ decision). */
  activeOrgId: string | null;
}

/** Membership context returned by the org gates. */
export interface OrgContext {
  user: CurrentUser;
  organizationId: string;
  orgRole: OrgRole;
}

// ---------------------------------------------------------------------------
// Secure reads (non-throwing, cached per request)
// ---------------------------------------------------------------------------

/**
 * The authenticated user, re-verified against the database. Returns `null` when
 * there is no valid session, the user no longer exists, or the account is
 * BANNED/DELETED (a stale token must never grant access to a blocked account).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      role: true,
      status: true,
      emailVerified: true,
      stripeCustomerId: true,
      sessionsInvalidatedAt: true,
    },
  });

  if (!user) return null;
  // Re-check status against the DB, not the (possibly stale) token.
  if (isBlockedStatus(user.status)) return null;

  // Enforce "sign out everywhere" / post-password-change invalidation: reject
  // any token minted before the cutoff. `authAt` is stamped at sign-in and
  // re-stamped on `update({ refreshAuthAt })` (see auth.ts). A missing authAt
  // (token predating this feature) is treated as older than any cutoff.
  if (user.sessionsInvalidatedAt) {
    const authAt = session.authAt ?? 0;
    if (authAt < user.sessionsInvalidatedAt.getTime()) return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.image,
    role: user.role,
    status: user.status,
    emailVerified: Boolean(user.emailVerified),
    stripeCustomerId: user.stripeCustomerId,
    activeOrgId: session.activeOrgId ?? null,
  };
});

/**
 * The current user's live membership in `organizationId`, or `null`. Read from
 * the database (the JWT's `activeOrgRole` is optimistic and not trusted here).
 */
export const getOrgMembership = cache(
  async (organizationId: string) => {
    const user = await getCurrentUser();
    if (!user) return null;

    return db.membership.findUnique({
      where: {
        userId_organizationId: { userId: user.id, organizationId },
      },
      select: { id: true, role: true, organizationId: true, userId: true },
    });
  },
);

// ---------------------------------------------------------------------------
// Authentication gates
// ---------------------------------------------------------------------------

/**
 * Assert an authenticated session, returning a 401 (renders `unauthorized.tsx`)
 * when signed out. Prefer this in Route Handlers and non-navigational contexts.
 * Matches the Next.js "verifySession" DAL convention.
 */
export const verifySession = cache(async (): Promise<CurrentUser> => {
  const user = await getCurrentUser();
  if (!user) unauthorized();
  return user;
});

/**
 * Assert an authenticated session, redirecting signed-out visitors to the
 * sign-in page (with a `callbackUrl` back to where they were). Prefer this for
 * protected pages so the UX matches the optimistic proxy redirect.
 */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(await signInPath());
  return user;
}

/** Like {@link requireUser} but also requires a verified email address. */
export async function requireVerifiedUser(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.emailVerified) {
    redirect(`/verify-email?email=${encodeURIComponent(user.email)}`);
  }
  return user;
}

// ---------------------------------------------------------------------------
// Platform-role / permission gates
// ---------------------------------------------------------------------------

/**
 * Require at least the given platform role. Signed-out visitors are redirected
 * to sign-in; authenticated-but-under-privileged users get a 403
 * (`forbidden.tsx`).
 */
export async function requireRole(role: PlatformRole): Promise<CurrentUser> {
  const user = await requireUser();
  if (!hasPlatformRole(user.role, role)) forbidden();
  return user;
}

/** Convenience: require the platform ADMIN role. */
export function requireAdmin(): Promise<CurrentUser> {
  return requireRole(PlatformRole.ADMIN);
}

/** Convenience: require MODERATOR or above. */
export function requireModerator(): Promise<CurrentUser> {
  return requireRole(PlatformRole.MODERATOR);
}

/**
 * Require a specific platform permission from the permission map. 403s when the
 * user lacks it (or is not ACTIVE). Optionally pass the resource for
 * ownership-aware permissions (e.g. `post.update.own`).
 */
export async function requirePermission(
  permission: Permission,
  resource?: ResourceRef,
): Promise<CurrentUser> {
  const user = await requireUser();
  if (!can(user, permission, resource)) forbidden();
  return user;
}

// ---------------------------------------------------------------------------
// Organization gates
// ---------------------------------------------------------------------------

/**
 * Require that the current user is a member of `organizationId` with at least
 * `role`. Non-members and under-privileged members get a 403. The live
 * membership is read from the DB, never from the token.
 */
export async function requireOrgRole(
  organizationId: string,
  role: OrgRole = OrgRole.MEMBER,
): Promise<OrgContext> {
  const user = await requireUser();
  const membership = await getOrgMembership(organizationId);
  if (!membership) forbidden();
  if (!hasOrgRole(membership.role, role)) forbidden();
  return { user, organizationId: membership.organizationId, orgRole: membership.role };
}

/** Require a specific org permission from the org permission map. */
export async function requireOrgPermission(
  organizationId: string,
  permission: OrgPermission,
): Promise<OrgContext> {
  const user = await requireUser();
  const membership = await getOrgMembership(organizationId);
  if (!membership) forbidden();
  if (!canInOrg(membership.role, permission)) forbidden();
  return { user, organizationId: membership.organizationId, orgRole: membership.role };
}

// ---------------------------------------------------------------------------
// Ownership (IDOR protection)
// ---------------------------------------------------------------------------

/**
 * IDOR guard for mutating Server Actions. Load the target record, then pass its
 * owner id here BEFORE mutating:
 *
 * ```ts
 * const post = await db.post.findUnique({ where: { id }, select: { authorId: true } });
 * if (!post) notFound();
 * await requireOwnership(post.authorId, { allowRoles: [PlatformRole.MODERATOR] });
 * ```
 *
 * The owner always passes. Otherwise, a caller holding one of `allowRoles`
 * (platform-role hierarchy applies) may act on someone else's resource
 * (moderation/admin override). Everyone else gets a 403.
 */
export async function requireOwnership(
  ownerId: string | null | undefined,
  options?: { allowRoles?: PlatformRole[] },
): Promise<CurrentUser> {
  const user = await requireUser();
  if (isOwner(user, ownerId)) return user;

  const allowRoles = options?.allowRoles ?? [];
  if (allowRoles.some((role) => hasPlatformRole(user.role, role))) return user;

  forbidden();
}

/** Pure predicate: is `user` the owner of a resource with `ownerId`? */
export function isOwner(
  user: Pick<CurrentUser, "id">,
  ownerId: string | null | undefined,
): boolean {
  return Boolean(ownerId) && ownerId === user.id;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Build `/sign-in?callbackUrl=<current path>` using the proxy-provided header. */
async function signInPath(): Promise<string> {
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-pathname");
  if (pathname && pathname.startsWith("/") && !pathname.startsWith("/sign-in")) {
    return `/sign-in?callbackUrl=${encodeURIComponent(pathname)}`;
  }
  return "/sign-in";
}
