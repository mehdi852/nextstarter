/**
 * Shared plan / pricing configuration — the single source of truth for both the
 * marketing pricing page (Phase 6) and Stripe billing (Phase 10).
 *
 * This module is intentionally framework-agnostic and free of any server-only
 * imports, so it can be imported from Client Components (the pricing cards) AND
 * from Server Actions / route handlers alike.
 *
 * Forward-compatibility (Phase 10 — Stripe):
 *  - `PlanId` / `BillingCycle` mirror the Prisma `SubscriptionPlan` /
 *    `BillingInterval` enums; use `toBillingInterval()` / `toSubscriptionPlan()`
 *    to convert at the persistence boundary.
 *  - Each paid plan carries the ENV KEY of its Stripe Price for each cycle
 *    (`stripePriceEnv`). Phase 10 reads those via `stripePriceId()` and swaps the
 *    checkout stub for a real Stripe Checkout Session — no change needed here or
 *    in the pricing UI.
 */

/** Mirrors the Prisma `SubscriptionPlan` enum values. */
export const PLAN_IDS = ["FREE", "PRO", "TEAM"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

/** Marketing-facing billing cycle. Maps to Prisma `BillingInterval`. */
export type BillingCycle = "monthly" | "annual";

/** Value in a feature-comparison cell: a checkmark (true), an x (false), or text. */
export type MatrixValue = boolean | string;

export type Plan = {
  id: PlanId;
  name: string;
  /** Short positioning line shown under the plan name. */
  description: string;
  /** Price in whole USD. `monthly` = pay monthly; `annual` = effective monthly when billed yearly. */
  price: { monthly: number; annual: number };
  /** What the primary CTA says. */
  cta: string;
  /** `true` for paid plans that will start Stripe Checkout in Phase 10. */
  checkout: boolean;
  /** Visually emphasized as the recommended plan. */
  highlighted?: boolean;
  /** Optional pill next to the name (e.g. "Most popular"). */
  badge?: string;
  /** Headline features listed on the plan card. */
  features: string[];
  /**
   * Env var names holding the Stripe Price IDs for each cycle. Read by
   * `stripePriceId()` in Phase 10. Undefined for the Free plan.
   */
  stripePriceEnv?: { monthly: string; annual: string };
};

export const PLANS: Plan[] = [
  {
    id: "FREE",
    name: "Free",
    description: "For individuals kicking the tires on a new idea.",
    price: { monthly: 0, annual: 0 },
    cta: "Start for free",
    checkout: false,
    features: [
      "Personal workspace",
      "Up to 1,000 records",
      "Email & Google sign-in",
      "Light & dark themes",
      "Community support",
    ],
  },
  {
    id: "PRO",
    name: "Pro",
    description: "For professionals who need room to grow.",
    price: { monthly: 19, annual: 15 },
    cta: "Upgrade to Pro",
    checkout: true,
    highlighted: true,
    badge: "Most popular",
    features: [
      "Everything in Free",
      "Unlimited records",
      "Advanced analytics",
      "API access & webhooks",
      "Custom domains",
      "Priority email support",
    ],
    stripePriceEnv: {
      monthly: "STRIPE_PRICE_PRO_MONTHLY",
      annual: "STRIPE_PRICE_PRO_ANNUAL",
    },
  },
  {
    id: "TEAM",
    name: "Team",
    description: "For teams that scale together.",
    price: { monthly: 49, annual: 39 },
    cta: "Upgrade to Team",
    checkout: true,
    features: [
      "Everything in Pro",
      "Up to 20 team members",
      "Organizations & roles",
      "Shared billing",
      "Audit logs",
      "Dedicated support",
    ],
    stripePriceEnv: {
      monthly: "STRIPE_PRICE_TEAM_MONTHLY",
      annual: "STRIPE_PRICE_TEAM_ANNUAL",
    },
  },
];

/** Comparison table: grouped features with a value per plan. */
export const FEATURE_MATRIX: Array<{
  section: string;
  rows: Array<{ label: string; values: Record<PlanId, MatrixValue> }>;
}> = [
  {
    section: "Usage",
    rows: [
      { label: "Workspaces", values: { FREE: "1", PRO: "Unlimited", TEAM: "Unlimited" } },
      { label: "Records", values: { FREE: "1,000", PRO: "Unlimited", TEAM: "Unlimited" } },
      { label: "Team members", values: { FREE: false, PRO: false, TEAM: "Up to 20" } },
      { label: "File storage", values: { FREE: "1 GB", PRO: "50 GB", TEAM: "500 GB" } },
    ],
  },
  {
    section: "Collaboration",
    rows: [
      { label: "Organizations", values: { FREE: false, PRO: false, TEAM: true } },
      { label: "Roles & permissions", values: { FREE: false, PRO: false, TEAM: true } },
      { label: "Member invitations", values: { FREE: false, PRO: false, TEAM: true } },
      { label: "Shared billing", values: { FREE: false, PRO: false, TEAM: true } },
    ],
  },
  {
    section: "Platform",
    rows: [
      { label: "API access & webhooks", values: { FREE: false, PRO: true, TEAM: true } },
      { label: "Advanced analytics", values: { FREE: false, PRO: true, TEAM: true } },
      { label: "Custom domains", values: { FREE: false, PRO: true, TEAM: true } },
      { label: "Audit logs", values: { FREE: false, PRO: false, TEAM: true } },
    ],
  },
  {
    section: "Security & support",
    rows: [
      { label: "Two-factor auth", values: { FREE: true, PRO: true, TEAM: true } },
      { label: "Community support", values: { FREE: true, PRO: true, TEAM: true } },
      { label: "Priority email support", values: { FREE: false, PRO: true, TEAM: true } },
      { label: "Dedicated support", values: { FREE: false, PRO: false, TEAM: true } },
    ],
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function getPlan(id: string | null | undefined): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as readonly string[]).includes(value);
}

/** Effective monthly price for a plan on a given cycle (whole USD). */
export function priceFor(plan: Plan, cycle: BillingCycle): number {
  return cycle === "annual" ? plan.price.annual : plan.price.monthly;
}

/** Total charged up front when billed annually (whole USD). */
export function annualTotal(plan: Plan): number {
  return plan.price.annual * 12;
}

/** Whole-percent savings of annual vs. monthly (0 for free/no-discount plans). */
export function annualSavingsPercent(plan: Plan): number {
  if (plan.price.monthly <= 0) return 0;
  const full = plan.price.monthly * 12;
  const discounted = annualTotal(plan);
  return Math.round((1 - discounted / full) * 100);
}

/** Format a whole-USD amount with no cents (e.g. 19 -> "$19"). */
export function formatUSD(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

// --- Phase 10 (Stripe) seams ------------------------------------------------

/** Maps the marketing cycle to the Prisma `BillingInterval` value. */
export function toBillingInterval(cycle: BillingCycle): "MONTH" | "YEAR" {
  return cycle === "annual" ? "YEAR" : "MONTH";
}

/** Maps a `PlanId` to the Prisma `SubscriptionPlan` value (identical strings). */
export function toSubscriptionPlan(id: PlanId): PlanId {
  return id;
}

/**
 * Resolve the Stripe Price ID for a plan + cycle. Returns `undefined` until the
 * matching env var is set (Phase 10). Kept here so the checkout action and the
 * webhook/portal code share one lookup.
 */
export function stripePriceId(
  plan: Plan,
  cycle: BillingCycle,
): string | undefined {
  const key = plan.stripePriceEnv?.[cycle];
  if (!key) return undefined;
  const value = process.env[key];
  return value && value.length > 0 ? value : undefined;
}

/**
 * Reverse lookup: given a Stripe Price ID (from a webhook subscription item),
 * find which plan + cycle it maps to by comparing against the configured env
 * price ids. Server-side only (reads unprefixed `process.env`). Returns `null`
 * for unknown prices so the webhook can fall back to `FREE`.
 */
export function planForPriceId(
  priceId: string | null | undefined,
): { plan: PlanId; cycle: BillingCycle } | null {
  if (!priceId) return null;
  for (const plan of PLANS) {
    if (!plan.stripePriceEnv) continue;
    for (const cycle of ["monthly", "annual"] as const) {
      if (stripePriceId(plan, cycle) === priceId) {
        return { plan: plan.id, cycle };
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Entitlements — plan-gating (feature access + limits), single source of truth
// ---------------------------------------------------------------------------
//
// Pure + client-safe: import from Server Components/Actions (via the server
// gates in `src/lib/billing.ts`) AND from Client Components (to show/hide
// upgrade prompts). These MUST mirror the marketing `FEATURE_MATRIX` above.

/** Higher = more capable. Used for `>=` plan comparisons (`planAtLeast`). */
export const PLAN_RANK: Record<PlanId, number> = {
  FREE: 0,
  PRO: 1,
  TEAM: 2,
};

/** Boolean capability flags gated by plan. */
export type PlanFeature =
  | "advancedAnalytics"
  | "apiAccess"
  | "customDomains"
  | "auditLogs"
  | "organizations"
  | "prioritySupport";

/** Numeric usage ceilings. `null` = unlimited. */
export interface PlanLimits {
  /** Max records; `null` = unlimited. */
  records: number | null;
  /** File storage in GB. */
  storageGb: number;
  /** Seats included (team plans). */
  teamMembers: number;
}

export interface PlanEntitlements {
  features: Record<PlanFeature, boolean>;
  limits: PlanLimits;
}

export const PLAN_ENTITLEMENTS: Record<PlanId, PlanEntitlements> = {
  FREE: {
    features: {
      advancedAnalytics: false,
      apiAccess: false,
      customDomains: false,
      auditLogs: false,
      organizations: false,
      prioritySupport: false,
    },
    limits: { records: 1000, storageGb: 1, teamMembers: 1 },
  },
  PRO: {
    features: {
      advancedAnalytics: true,
      apiAccess: true,
      customDomains: true,
      auditLogs: false,
      organizations: false,
      prioritySupport: true,
    },
    limits: { records: null, storageGb: 50, teamMembers: 1 },
  },
  TEAM: {
    features: {
      advancedAnalytics: true,
      apiAccess: true,
      customDomains: true,
      auditLogs: true,
      organizations: true,
      prioritySupport: true,
    },
    limits: { records: null, storageGb: 500, teamMembers: 20 },
  },
};

/** Does `planId` grant `feature`? Unknown plans are treated as no access. */
export function planHasFeature(
  planId: PlanId | string | null | undefined,
  feature: PlanFeature,
): boolean {
  if (!isPlanId(planId)) return false;
  return PLAN_ENTITLEMENTS[planId].features[feature];
}

/** Numeric limit for `planId` (`null` = unlimited or unknown plan). */
export function planLimit(
  planId: PlanId | string | null | undefined,
  key: keyof PlanLimits,
): number | null {
  if (!isPlanId(planId)) return null;
  return PLAN_ENTITLEMENTS[planId].limits[key];
}

/** Is `planId` at least `minimum` in the plan hierarchy? */
export function planAtLeast(
  planId: PlanId | string | null | undefined,
  minimum: PlanId,
): boolean {
  if (!isPlanId(planId)) return false;
  return PLAN_RANK[planId] >= PLAN_RANK[minimum];
}
