import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { env } from "@/lib/env";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Prisma client singleton (server-only).
 *
 * Prisma 7 uses the client-side query compiler, so the runtime client needs a
 * driver adapter. We use `@prisma/adapter-pg` (node-postgres) against the
 * Supabase transaction pooler (DATABASE_URL, port 6543). Migrations use a
 * direct/session connection (DIRECT_URL) via the Prisma CLI — not this client.
 *
 * A single instance is cached on `globalThis` in development so Next.js HMR
 * doesn't open a new connection pool on every reload.
 */
function createPrismaClient() {
  const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
  return new PrismaClient({
    adapter,
    log:
      env.NODE_ENV === "development"
        ? ["query", "warn", "error"]
        : ["warn", "error"],
  });
}

type PrismaClientSingleton = ReturnType<typeof createPrismaClient>;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined;
};

export const db: PrismaClientSingleton =
  globalForPrisma.prisma ?? createPrismaClient();

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

// Convenience alias — some code/generators refer to it as `prisma`.
export { db as prisma };
