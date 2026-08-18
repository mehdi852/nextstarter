/**
 * Authorization policy — the single source of truth for "who may do what".
 *
 * This module is **pure and dependency-free** (no DB, no `server-only`): it maps
 * roles to permissions and exposes predicate helpers. It is imported by the DAL
 * (`src/lib/dal.ts`) — the actual auth gate — and may also be used in Server
 * Components to show/hide UI. It must NEVER be the only line of defence: every
 * mutation re-checks through the DAL against the database.
 *
 * Two independent axes:
 *  - **Platform role** (`PlatformRole`: USER < MODERATOR < ADMIN) — site-wide
 *    capabilities (admin panel, moderation, audit log…).
 *  - **Organization role** (`OrgRole`: MEMBER < ADMIN < OWNER) — capabilities
 *    scoped to a single organization (members, settings, billing…).
 *
 * Both use a rank hierarchy: a higher role inherits every permission of the
 * roles beneath it.
 */
import {
  OrgRole,
  PlatformRole,
  UserStatus,
} from "@/generated/prisma/client";

// ---------------------------------------------------------------------------
// Role hierarchy
// ---------------------------------------------------------------------------

/** Higher number = more privileged. Used for `>=` comparisons. */
export const PLATFORM_ROLE_RANK: Record<PlatformRole, number> = {
  [PlatformRole.USER]: 0,
  [PlatformRole.MODERATOR]: 1,
  [PlatformRole.ADMIN]: 2,
};

export const ORG_ROLE_RANK: Record<OrgRole, number> = {
  [OrgRole.MEMBER]: 0,
  [OrgRole.ADMIN]: 1,
  [OrgRole.OWNER]: 2,
};

/** Does `actual` satisfy the `required` platform role (at or above it)? */
export function hasPlatformRole(
  actual: PlatformRole,
  required: PlatformRole,
): boolean {
  return PLATFORM_ROLE_RANK[actual] >= PLATFORM_ROLE_RANK[required];
}

/** Does `actual` satisfy the `required` org role (at or above it)? */
export function hasOrgRole(actual: OrgRole, required: OrgRole): boolean {
  return ORG_ROLE_RANK[actual] >= ORG_ROLE_RANK[required];
}

/** Only ACTIVE accounts may perform gated actions; the rest are locked out. */
export function isActiveStatus(status: UserStatus): boolean {
  return status === UserStatus.ACTIVE;
}

/** BANNED/DELETED accounts must not hold a usable session at all. */
export function isBlockedStatus(status: UserStatus): boolean {
  return status === UserStatus.BANNED || status === UserStatus.DELETED;
}

// ---------------------------------------------------------------------------
// Platform permissions
// ---------------------------------------------------------------------------

export type Permission =
  // Admin panel (Phase 11)
  | "admin.access"
  | "admin.users.read"
  | "admin.users.manage" // change role, suspend, ban, delete
  | "admin.orgs.manage"
  | "admin.subscriptions.read"
  | "admin.settings.manage"
  | "admin.flags.manage"
  | "audit.read"
  // Moderation (Phase 12)
  | "moderation.access"
  | "moderation.reports.resolve"
  | "moderation.content.hide"
  | "moderation.users.sanction"
  // Contact/support inbox (Phase 13)
  | "contact.inbox.manage"
  // Content authored by the current user (Phase 9/12)
  | "post.create"
  | "post.update.own"
  | "post.delete.own"
  // Content authored by anyone (moderator/admin override)
  | "post.update.any"
  | "post.delete.any";

/**
 * Permissions granted *directly* at each platform role. Effective permissions
 * are the union of a role's own grants plus every lower role's grants (see
 * {@link permissionsForRole}).
 */
const PLATFORM_ROLE_GRANTS: Record<PlatformRole, readonly Permission[]> = {
  [PlatformRole.USER]: ["post.create", "post.update.own", "post.delete.own"],
  [PlatformRole.MODERATOR]: [
    "moderation.access",
    "moderation.reports.resolve",
    "moderation.content.hide",
    "moderation.users.sanction",
    "post.update.any",
  ],
  [PlatformRole.ADMIN]: [
    "admin.access",
    "admin.users.read",
    "admin.users.manage",
    "admin.orgs.manage",
    "admin.subscriptions.read",
    "admin.settings.manage",
    "admin.flags.manage",
    "audit.read",
    "contact.inbox.manage",
    "post.delete.any",
  ],
};

/** Actions a resource *owner* may always perform on their own resource. */
const OWNER_SELF_PERMISSIONS = new Set<Permission>([
  "post.update.own",
  "post.delete.own",
]);

const ALL_PLATFORM_ROLES = Object.values(PlatformRole);

/** Memoized effective permission sets (role → every inherited permission). */
const effectivePermissionCache = new Map<PlatformRole, ReadonlySet<Permission>>();

/** The full set of permissions a platform role holds, including inherited ones. */
export function permissionsForRole(role: PlatformRole): ReadonlySet<Permission> {
  const cached = effectivePermissionCache.get(role);
  if (cached) return cached;

  const set = new Set<Permission>();
  for (const candidate of ALL_PLATFORM_ROLES) {
    if (PLATFORM_ROLE_RANK[candidate] <= PLATFORM_ROLE_RANK[role]) {
      for (const permission of PLATFORM_ROLE_GRANTS[candidate]) set.add(permission);
    }
  }
  effectivePermissionCache.set(role, set);
  return set;
}

/** Minimal shape `can()` needs — satisfied by the DAL's `CurrentUser`. */
export interface AuthUser {
  id: string;
  role: PlatformRole;
  status: UserStatus;
}

/** A resource being acted upon, for ownership-aware checks. */
export interface ResourceRef {
  /** The id of the user who owns the resource (e.g. `post.authorId`). */
  ownerId?: string | null;
}

/**
 * The core platform authorization predicate: `can(user, action, resource?)`.
 *
 * - Inactive (suspended/banned/deleted) users can do nothing gated.
 * - A resource owner may perform owner-scoped actions on their own resource.
 * - Otherwise the user's effective role permissions decide.
 */
export function can(
  user: AuthUser,
  permission: Permission,
  resource?: ResourceRef,
): boolean {
  if (!isActiveStatus(user.status)) return false;

  if (
    OWNER_SELF_PERMISSIONS.has(permission) &&
    resource?.ownerId &&
    resource.ownerId === user.id
  ) {
    return true;
  }

  return permissionsForRole(user.role).has(permission);
}

// ---------------------------------------------------------------------------
// Organization permissions
// ---------------------------------------------------------------------------

export type OrgPermission =
  | "org.view"
  | "org.content.create"
  | "org.content.manage" // edit/remove any content in the org
  | "org.members.invite"
  | "org.members.remove"
  | "org.members.role" // change another member's role
  | "org.settings.manage" // rename, slug, logo
  | "org.billing.manage"
  | "org.transfer" // transfer ownership
  | "org.delete";

const ORG_ROLE_GRANTS: Record<OrgRole, readonly OrgPermission[]> = {
  [OrgRole.MEMBER]: ["org.view", "org.content.create"],
  [OrgRole.ADMIN]: [
    "org.content.manage",
    "org.members.invite",
    "org.members.remove",
    "org.members.role",
    "org.settings.manage",
  ],
  [OrgRole.OWNER]: ["org.billing.manage", "org.transfer", "org.delete"],
};

const ALL_ORG_ROLES = Object.values(OrgRole);

const effectiveOrgPermissionCache = new Map<OrgRole, ReadonlySet<OrgPermission>>();

/** The full set of org permissions a role holds, including inherited ones. */
export function orgPermissionsForRole(
  role: OrgRole,
): ReadonlySet<OrgPermission> {
  const cached = effectiveOrgPermissionCache.get(role);
  if (cached) return cached;

  const set = new Set<OrgPermission>();
  for (const candidate of ALL_ORG_ROLES) {
    if (ORG_ROLE_RANK[candidate] <= ORG_ROLE_RANK[role]) {
      for (const permission of ORG_ROLE_GRANTS[candidate]) set.add(permission);
    }
  }
  effectiveOrgPermissionCache.set(role, set);
  return set;
}

/** Org-scoped authorization predicate. `orgRole` comes from a `Membership`. */
export function canInOrg(orgRole: OrgRole, permission: OrgPermission): boolean {
  return orgPermissionsForRole(orgRole).has(permission);
}
