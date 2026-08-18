// Module augmentation for Auth.js v5 (next-auth).
// Extends the Session, User, and JWT shapes with our platform fields so that
// `auth()`, `useSession()`, and the jwt/session callbacks are fully typed.
//
// Enums are the Prisma `as const` union types (string-literal unions), imported
// from the generated client. See src/generated/prisma.
import type { DefaultSession } from "next-auth";
import type { OrgRole, PlatformRole, UserStatus } from "@/generated/prisma/client";

declare module "next-auth" {
  /**
   * The shape returned by `auth()` and exposed to `useSession()`.
   * `user.id`, `user.role`, and `user.status` are always present once signed in;
   * `activeOrgId`/`activeOrgRole` describe the currently selected organization
   * (null when operating in the personal/individual context).
   */
  interface Session {
    user: {
      id: string;
      role: PlatformRole;
      status: UserStatus;
    } & DefaultSession["user"];
    activeOrgId: string | null;
    activeOrgRole: OrgRole | null;
    /** When this token family was minted (ms epoch). Compared against
     * `User.sessionsInvalidatedAt` in the DAL to enforce "sign out everywhere". */
    authAt: number | null;
  }

  /** The `User` passed to callbacks (from the adapter or the Credentials authorize()). */
  interface User {
    role?: PlatformRole;
    status?: UserStatus;
  }
}

// The jwt()/session() callbacks are typed against @auth/core's JWT interface,
// which `next-auth/jwt` only re-exports (`export *`). Augmenting the re-export
// does not merge into the source interface, so we augment @auth/core/jwt here.
declare module "@auth/core/jwt" {
  /** Custom claims carried in the encrypted JWT (session strategy = "jwt"). */
  interface JWT {
    role?: PlatformRole;
    status?: UserStatus;
    activeOrgId?: string | null;
    activeOrgRole?: OrgRole | null;
    /** Instant this token family was minted (ms epoch). Set at sign-in and on an
     * explicit `update({ refreshAuthAt })` (e.g. after a password change). */
    authAt?: number | null;
  }
}
