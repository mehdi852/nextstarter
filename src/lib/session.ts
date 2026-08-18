import "server-only";

import { cache } from "react";

import { auth } from "@/auth";
import type { Session } from "next-auth";

/**
 * Lightweight server-side session helpers for Phase 3.
 *
 * These wrap Auth.js's `auth()` and are safe to call in Server Components, Route
 * Handlers, and Server Actions. `cache()` dedupes the lookup within a single
 * render pass.
 *
 * NOTE: The authoritative authorization layer (requireUser / requireRole /
 * ownership checks, redirecting DAL) is built in Phase 4 (src/lib/dal.ts) and
 * performs the secure DB re-check. Prefer that for gating; use these for simple
 * reads.
 */

export const getSession = cache(async (): Promise<Session | null> => {
  return auth();
});

export const getCurrentUser = cache(async () => {
  const session = await getSession();
  return session?.user ?? null;
});

export async function isAuthenticated(): Promise<boolean> {
  const session = await getSession();
  return Boolean(session?.user?.id);
}
