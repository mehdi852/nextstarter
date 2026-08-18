import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";
import { getCurrentUser, getOrgMembership } from "@/lib/dal";
import { slugify } from "@/lib/validations/organization";
import { OrgRole } from "@/generated/prisma/client";

/**
 * Server-only data loaders and invariant guards for Teams / Organizations
 * (Phase 9). Authorization itself stays in the DAL (`requireOrgRole` /
 * `requireOrgPermission`); this module handles reads, slug uniqueness, and the
 * "last owner" invariant that several actions must enforce.
 */

export interface UserOrganizationSummary {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  role: OrgRole;
  memberCount: number;
}

/** Every organization the user belongs to, with their role + member count. */
export async function getUserOrganizations(
  userId: string,
): Promise<UserOrganizationSummary[]> {
  const memberships = await db.membership.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      role: true,
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
          image: true,
          _count: { select: { memberships: true } },
        },
      },
    },
  });

  return memberships.map((m) => ({
    id: m.organization.id,
    name: m.organization.name,
    slug: m.organization.slug,
    image: m.organization.image,
    role: m.role,
    memberCount: m.organization._count.memberships,
  }));
}

/** Load an organization by its unique slug (cached per request). */
export const getOrganizationBySlug = cache(async (slug: string) => {
  return db.organization.findUnique({ where: { slug } });
});

/**
 * Resolve an organization from a URL handle that may be **either** its canonical
 * `slug` or its immutable `id` (cached per request).
 *
 * The dashboard org routes are slug-keyed (`/dashboard/organizations/[slug]`)
 * while the admin routes and many internal references key on the id. A deep
 * link, bookmark, or cross-reference that carries the id would otherwise miss a
 * slug-only lookup and 404 even though the organization exists. Resolving by
 * slug first (the canonical form) and falling back to the id keeps those links
 * working; the org layout then redirects id hits to the canonical slug URL.
 *
 * `id` and `slug` are both globally unique and never collide, so the fallback
 * can't resolve the wrong organization.
 */
export const getOrganizationByHandle = cache(async (handle: string) => {
  const bySlug = await db.organization.findUnique({ where: { slug: handle } });
  if (bySlug) return bySlug;
  return db.organization.findUnique({ where: { id: handle } });
});

/**
 * Resolve the current user's active organization from the JWT's `activeOrgId`,
 * re-verifying live membership against the DB. Returns `null` when there is no
 * active org, the org was deleted, or the user is no longer a member (so a stale
 * token never yields a phantom context).
 */
export const getActiveOrganization = cache(async () => {
  const user = await getCurrentUser();
  if (!user?.activeOrgId) return null;

  const membership = await getOrgMembership(user.activeOrgId);
  if (!membership) return null;

  const organization = await db.organization.findUnique({
    where: { id: user.activeOrgId },
    select: { id: true, name: true, slug: true, image: true },
  });
  if (!organization) return null;

  return { ...organization, role: membership.role };
});

/** How many OWNERs an organization currently has (for last-owner guards). */
export async function countOrgOwners(organizationId: string): Promise<number> {
  return db.membership.count({
    where: { organizationId, role: OrgRole.OWNER },
  });
}

/**
 * Generate a globally-unique slug from a desired value. Tries the base first,
 * then `-2`, `-3`, … and finally a short random suffix. `excludeId` lets the
 * settings/rename flow keep its own current slug.
 */
export async function generateUniqueOrgSlug(
  desired: string,
  excludeId?: string,
): Promise<string> {
  const base = slugify(desired) || "team";

  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const existing = await db.organization.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeId) return candidate;
  }

  // Extremely unlikely fall-through: guarantee uniqueness with entropy.
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Build a stable per-organization logo object key (Supabase Storage). */
export function orgLogoObjectPath(
  organizationId: string,
  fileName: string,
): string {
  const ext = fileName.includes(".")
    ? fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase()
    : "png";
  return `org/${organizationId}/logo.${ext}`;
}
