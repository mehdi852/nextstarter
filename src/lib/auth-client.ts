"use client";

/**
 * Client-side auth helpers. Re-exported from `next-auth/react` so client
 * components import from a single stable path (`@/lib/auth-client`) rather than
 * reaching into the library directly.
 *
 * For Server Components / Actions use `auth`, `signIn`, `signOut` from `@/auth`
 * (or the helpers in `@/lib/session`) instead.
 */
export { useSession, signIn, signOut } from "next-auth/react";
