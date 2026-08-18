"use client";

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react";

/**
 * Client wrapper around Auth.js's SessionProvider, mounted once in the root
 * layout so `useSession()` works anywhere in the client tree.
 *
 * We intentionally do NOT pass a server-fetched `session` prop: doing so would
 * force every page (including static marketing pages) to render dynamically.
 * The provider fetches the session client-side on mount instead. Server
 * Components should read the session via `auth()` / `getSession()` directly.
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  return <NextAuthSessionProvider>{children}</NextAuthSessionProvider>;
}
