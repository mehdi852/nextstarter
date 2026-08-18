import { z } from "zod";

/**
 * Centralized, boot-time environment validation.
 *
 * - Server secrets are UNPREFIXED and validated only on the server. Never import
 *   a secret from `env` into a Client Component — Next.js does not expose
 *   unprefixed vars to the browser bundle, so they read as `undefined` there.
 * - Client values use the NEXT_PUBLIC_ prefix and are safe to read anywhere.
 *
 * Validation runs when this module is first imported (i.e. at server boot, via
 * `src/lib/db.ts`, `src/auth.ts`, etc.). Set SKIP_ENV_VALIDATION=1 to bypass it
 * for lint-only CI or Docker image builds where the real environment is absent.
 */

const skip =
  !!process.env.SKIP_ENV_VALIDATION &&
  process.env.SKIP_ENV_VALIDATION !== "false" &&
  process.env.SKIP_ENV_VALIDATION !== "0";

const isServer = typeof window === "undefined";

// --- Schemas ----------------------------------------------------------------

const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // Database (Supabase Postgres via Prisma)
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DIRECT_URL: z.string().min(1, "DIRECT_URL is required"),

  // Auth.js v5
  AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required"),

  // Optional until their phase lands, so the app boots during incremental
  // development. Promote each to required as its integration is wired up.
  AUTH_URL: z.string().optional(),
  AUTH_GOOGLE_ID: z.string().optional(),
  AUTH_GOOGLE_SECRET: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  // Stripe Price IDs per plan/interval (read by src/lib/plans.ts). Optional
  // until created in the Stripe Dashboard; checkout degrades gracefully.
  STRIPE_PRICE_PRO_MONTHLY: z.string().optional(),
  STRIPE_PRICE_PRO_ANNUAL: z.string().optional(),
  STRIPE_PRICE_TEAM_MONTHLY: z.string().optional(),
  STRIPE_PRICE_TEAM_ANNUAL: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  // Default Reply-To for transactional email. Defaults to siteConfig.supportEmail
  // when unset (see src/lib/mail.ts); individual sends may override it.
  EMAIL_REPLY_TO: z.string().optional(),
  // Where public contact-form notifications are delivered. Defaults to
  // siteConfig.supportEmail when unset (see src/lib/mail.ts).
  CONTACT_INBOX_EMAIL: z.string().optional(),

  // SEO indexability switch (see src/lib/seo.ts → isIndexingEnabled()).
  //   "true"/"1"  → always allow indexing (robots + sitemap advertise the site)
  //   "false"/"0" → always noindex (use on staging / preview / non-prod)
  //   unset       → index only in real production (never previews or dev)
  // Default is safe: previews and local dev are never indexed.
  SITE_INDEXABLE: z.string().optional(),
});

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
});

// NEXT_PUBLIC_* must be referenced statically so Next.js can inline them into
// the client bundle at build time.
const clientInput = {
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
};

// --- Parse ------------------------------------------------------------------

function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");
}

function parseClient(): z.infer<typeof clientSchema> {
  if (skip) return clientInput as z.infer<typeof clientSchema>;
  const parsed = clientSchema.safeParse(clientInput);
  if (!parsed.success) {
    throw new Error(
      `Invalid client environment variables:\n${formatIssues(parsed.error)}`,
    );
  }
  return parsed.data;
}

function parseServer(): z.infer<typeof serverSchema> {
  if (skip) return process.env as unknown as z.infer<typeof serverSchema>;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Invalid server environment variables:\n${formatIssues(parsed.error)}`,
    );
  }
  return parsed.data;
}

const clientEnv = parseClient();
// Secrets are validated/read on the server only; on the client the server
// object is empty (its keys resolve to `undefined`, never leaked to the bundle).
const serverEnv = isServer
  ? parseServer()
  : ({} as z.infer<typeof serverSchema>);

export const env = {
  ...serverEnv,
  ...clientEnv,
};

export type Env = typeof env;
