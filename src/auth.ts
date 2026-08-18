import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { signInSchema } from "@/lib/validations/auth";
import { UserStatus } from "@/generated/prisma/client";

/**
 * Auth.js v5 configuration (NextStarter).
 *
 * - Session strategy is **JWT** — required by the Credentials provider (no DB
 *   session rows for credential logins). Users/accounts are still persisted via
 *   the PrismaAdapter so OAuth accounts, verification, etc. work.
 * - The JWT carries `userId` (as `sub`), platform `role`, account `status`, and
 *   the active organization (`activeOrgId`/`activeOrgRole`). DB is only queried
 *   on sign-in and on explicit `update()` — never on every request.
 * - Primary authZ still happens in the server-only DAL (Phase 4); these callbacks
 *   only shape the token/session.
 *
 * Enums are Prisma string-literal unions imported from the generated client.
 */

/** Whether Google OAuth is configured (drives the button on the sign-in page). */
export const isGoogleAuthEnabled = Boolean(
  env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET,
);

const providers: NextAuthConfig["providers"] = [
  Credentials({
    // These only shape Auth.js's built-in page (which we override); real
    // validation happens below and in the Server Actions.
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    authorize: async (credentials) => {
      const parsed = signInSchema.safeParse(credentials);
      if (!parsed.success) return null;

      const { email, password } = parsed.data;

      const user = await db.user.findUnique({ where: { email } });
      // No account, or an OAuth-only account without a password set.
      if (!user?.passwordHash) return null;

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) return null;

      // Blocked accounts cannot obtain a session at all.
      if (user.status === UserStatus.BANNED || user.status === UserStatus.DELETED) {
        return null;
      }

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
        role: user.role,
        status: user.status,
      };
    },
  }),
];

if (isGoogleAuthEnabled) {
  providers.unshift(
    Google({
      clientId: env.AUTH_GOOGLE_ID,
      clientSecret: env.AUTH_GOOGLE_SECRET,
      // Link a Google login to an existing same-email account. Safe because
      // Google verifies email ownership; revisit if adding unverified providers.
      allowDangerousEmailAccountLinking: true,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: env.AUTH_SECRET,
  trustHost: true,
  pages: {
    signIn: "/sign-in",
    error: "/sign-in", // surface ?error= on our own page
    verifyRequest: "/verify-email",
  },
  providers,
  callbacks: {
    /** Block banned/deleted accounts (covers OAuth; credentials handled in authorize). */
    async signIn({ user }) {
      if (!user?.id) return true;
      const dbUser = await db.user.findUnique({
        where: { id: user.id },
        select: { status: true },
      });
      if (
        dbUser?.status === UserStatus.BANNED ||
        dbUser?.status === UserStatus.DELETED
      ) {
        return false;
      }
      return true;
    },

    /** Seed custom claims on sign-in; refresh active org / auth time on update(). */
    async jwt({ token, user, trigger, session }) {
      // Initial sign-in — `user` is present. Load role/status + default org.
      if (user?.id) {
        const dbUser = await db.user.findUnique({
          where: { id: user.id },
          select: {
            role: true,
            status: true,
            memberships: {
              orderBy: { createdAt: "asc" },
              take: 1,
              select: { organizationId: true, role: true },
            },
          },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.status = dbUser.status;
          const first = dbUser.memberships[0];
          token.activeOrgId = first?.organizationId ?? null;
          token.activeOrgRole = first?.role ?? null;
        }
        // Stamp when this token family was minted (drives session invalidation).
        token.authAt = Date.now();
      }

      // After a password change, the current device re-stamps its token via
      // `update({ refreshAuthAt: <now> })` so it survives its own
      // `sessionsInvalidatedAt` bump while other devices are signed out.
      if (
        trigger === "update" &&
        session &&
        typeof session === "object" &&
        (session as { refreshAuthAt?: unknown }).refreshAuthAt
      ) {
        token.authAt = Date.now();
      }

      // Allow switching the active organization via `update({ activeOrgId })`
      // (used by the org switcher in Phase 9).
      if (trigger === "update" && session && typeof session === "object") {
        const next = (session as { activeOrgId?: string | null }).activeOrgId;
        if (next !== undefined) {
          token.activeOrgId = next ?? null;
          if (token.sub && next) {
            const membership = await db.membership.findUnique({
              where: {
                userId_organizationId: {
                  userId: token.sub,
                  organizationId: next,
                },
              },
              select: { role: true },
            });
            token.activeOrgRole = membership?.role ?? null;
          } else {
            token.activeOrgRole = null;
          }
        }
      }

      return token;
    },

    /** Expose the custom claims to `auth()` / `useSession()`. */
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        if (token.role) session.user.role = token.role;
        if (token.status) session.user.status = token.status;
      }
      session.activeOrgId = token.activeOrgId ?? null;
      session.activeOrgRole = token.activeOrgRole ?? null;
      session.authAt = token.authAt ?? null;
      return session;
    },
  },
  events: {
    /**
     * First OAuth sign-in links an account — the provider (Google) has verified
     * the email, so mark it verified locally too.
     */
    async linkAccount({ user }) {
      if (user.id) {
        await db.user.update({
          where: { id: user.id },
          data: { emailVerified: new Date() },
        });
      }
    },
  },
});
