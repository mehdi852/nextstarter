import path from "node:path";

import { loadEnvConfig } from "@next/env";
import { defineConfig, env } from "prisma/config";

/**
 * Prisma 7 configuration.
 *
 * Prisma 7 no longer auto-loads `.env`. This project keeps secrets in
 * `.env.local` (Next.js convention), so we use `@next/env` — the exact loader
 * Next.js uses — to populate `process.env` before the Prisma CLI reads
 * `env("DATABASE_URL")` / `env("DIRECT_URL")` from the datasource block.
 *
 * `loadEnvConfig` reads `.env`, `.env.local`, `.env.<NODE_ENV>`, etc. with the
 * same precedence as the app, so `prisma migrate/generate/db/studio` see the
 * same connection strings the running app does.
 */
const projectDir = process.cwd();
loadEnvConfig(projectDir);

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  // Prisma 7 moves the CLI/Migrate connection URL out of the schema and into
  // config. Migrations must use a DIRECT (non-transaction-pooled) connection —
  // the Supabase session pooler (DIRECT_URL, port 5432) — not the 6543 pooler.
  datasource: {
    url: env("DIRECT_URL"),
  },
  migrations: {
    path: path.join("prisma", "migrations"),
    // Seed script (Phase 18). Run via `jiti` (already in the dependency tree
    // via Prisma's own config loader) because the generated client uses
    // extensionless imports that plain Node ESM cannot resolve.
    seed: "jiti prisma/seed.ts",
  },
});
