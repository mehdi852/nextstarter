import { z } from "zod";

import { emailSchema } from "./auth";

/**
 * Shared, client-safe zod schemas + helpers for the Teams / Organizations
 * flows (Phase 9). Imported on BOTH sides: react-hook-form's `zodResolver` on
 * the client and re-validated inside every org Server Action (defense in depth
 * — never trust the client form).
 *
 * This module is pure (no DB, no `server-only`) so the create/settings forms and
 * the switcher can import `slugify`, the role labels, and the schemas directly.
 */

// --- Slugs -------------------------------------------------------------------

/**
 * Slugs that must never be taken by an organization — they collide with app
 * routes or are otherwise reserved. Checked in the schema AND in the action's
 * uniqueness handling.
 */
export const RESERVED_ORG_SLUGS: ReadonlySet<string> = new Set([
  "api",
  "admin",
  "dashboard",
  "settings",
  "new",
  "organizations",
  "organization",
  "org",
  "orgs",
  "invitations",
  "invite",
  "sign-in",
  "sign-up",
  "signin",
  "signup",
  "login",
  "logout",
  "auth",
  "verify-email",
  "reset-password",
  "forgot-password",
  "billing",
  "pricing",
  "about",
  "features",
  "faq",
  "blog",
  "contact",
  "terms",
  "privacy",
  "cookies",
  "www",
  "app",
  "help",
  "support",
  "styleguide",
]);

export const ORG_SLUG_MIN = 2;
export const ORG_SLUG_MAX = 40;

/** URL-safe slug: lowercase alphanumerics separated by single hyphens. */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Derive a URL-safe base slug from arbitrary text (e.g. an org name). The
 * Server Action still guarantees global uniqueness on top of this.
 */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritical marks
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // non-alphanumerics -> hyphen
    .replace(/^-+|-+$/g, "") // trim leading/trailing hyphens
    .replace(/-{2,}/g, "-") // collapse repeats
    .slice(0, ORG_SLUG_MAX)
    .replace(/-+$/g, ""); // re-trim after slice
}

export const orgNameSchema = z
  .string()
  .trim()
  .min(2, { message: "Name must be at least 2 characters." })
  .max(60, { message: "Name must be at most 60 characters." });

export const orgSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(ORG_SLUG_MIN, { message: "Slug must be at least 2 characters." })
  .max(ORG_SLUG_MAX, { message: "Slug must be at most 40 characters." })
  .regex(SLUG_PATTERN, {
    message: "Use lowercase letters, numbers, and single hyphens only.",
  })
  .refine((value) => !RESERVED_ORG_SLUGS.has(value), {
    message: "That slug is reserved. Please choose another.",
  });

// --- Roles -------------------------------------------------------------------

/**
 * Roles that can be assigned via invitations and role changes. OWNER is
 * intentionally excluded — ownership moves only through the atomic "transfer
 * ownership" flow, never a direct role edit.
 */
export const ASSIGNABLE_ORG_ROLES = ["ADMIN", "MEMBER"] as const;
export type AssignableOrgRole = (typeof ASSIGNABLE_ORG_ROLES)[number];

/** Human label for an `OrgRole` value. */
export function orgRoleLabel(role: string): string {
  switch (role) {
    case "OWNER":
      return "Owner";
    case "ADMIN":
      return "Admin";
    case "MEMBER":
      return "Member";
    default:
      return role;
  }
}

/** Badge variant used to display each org role consistently. */
export function orgRoleBadgeVariant(
  role: string,
): "brand" | "secondary" | "outline" {
  switch (role) {
    case "OWNER":
      return "brand";
    case "ADMIN":
      return "secondary";
    default:
      return "outline";
  }
}

// --- Create / update ---------------------------------------------------------

export const createOrganizationSchema = z.object({
  name: orgNameSchema,
  slug: orgSlugSchema,
});
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;

export const updateOrganizationSchema = z.object({
  name: orgNameSchema,
  slug: orgSlugSchema,
});
export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>;

// --- Invitations -------------------------------------------------------------

export const inviteMemberSchema = z.object({
  email: emailSchema,
  role: z.enum(ASSIGNABLE_ORG_ROLES),
});
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;

// --- Membership management ---------------------------------------------------

export const changeMemberRoleSchema = z.object({
  role: z.enum(ASSIGNABLE_ORG_ROLES),
});
export type ChangeMemberRoleInput = z.infer<typeof changeMemberRoleSchema>;

export const transferOwnershipSchema = z.object({
  membershipId: z.string().min(1, { message: "Select a member." }),
});
export type TransferOwnershipInput = z.infer<typeof transferOwnershipSchema>;

// --- Danger zone -------------------------------------------------------------

/**
 * The delete confirmation must match the org slug (checked in the action, where
 * the slug is known). Here we only require a non-empty string.
 */
export const deleteOrganizationSchema = z.object({
  confirmation: z.string().min(1, { message: "Type the slug to confirm." }),
});
export type DeleteOrganizationInput = z.infer<typeof deleteOrganizationSchema>;

// --- Logo upload (Supabase Storage) ------------------------------------------

/** Org logos: same constraints as avatars (small raster images, no SVG). */
export const ORG_LOGO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const ORG_LOGO_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export const orgLogoUploadSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  contentType: z
    .string()
    .refine((t) => (ORG_LOGO_MIME_TYPES as readonly string[]).includes(t), {
      message: "Unsupported image type. Use PNG, JPEG, WEBP, or GIF.",
    }),
  size: z
    .number()
    .int()
    .positive()
    .max(ORG_LOGO_MAX_BYTES, { message: "Image must be 5 MB or smaller." }),
});
export type OrgLogoUploadInput = z.infer<typeof orgLogoUploadSchema>;

// --- Posts (org-scoped example content) --------------------------------------

export const createPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: "Give your post a title." })
    .max(140, { message: "Title must be at most 140 characters." }),
  content: z
    .string()
    .trim()
    .max(5000, { message: "Content must be at most 5000 characters." })
    .optional(),
});
export type CreatePostInput = z.infer<typeof createPostSchema>;

// --- Shared action results ---------------------------------------------------

/**
 * Discriminated result for the RHF-driven org Server Actions. `fieldErrors`
 * maps a field name to messages (→ `form.setError`); `message` is a form-level
 * notice (→ `toast`).
 *
 * The optional `activeOrg`, `orgId`, and `slug` carry post-mutation intent back
 * to the client: when `activeOrg` is present the client calls
 * `useSession().update({ activeOrgId: activeOrg.id })` so the JWT-based active
 * organization follows the mutation (create / accept / leave / delete).
 */
export type OrgActionResult =
  | {
      ok: true;
      message?: string;
      orgId?: string;
      slug?: string;
      activeOrg?: { id: string | null };
    }
  | { ok: false; message?: string; fieldErrors?: Record<string, string[]> };
