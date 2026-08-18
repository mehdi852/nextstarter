/**
 * Cookie-consent constants + helpers shared by the client banner, the footer
 * "Cookie preferences" trigger, and any analytics/marketing scripts that gate on
 * consent. Deliberately dependency-free — no `next/headers`, no "use client" — so
 * it can be imported from either side (mirrors `src/lib/theme.ts`).
 *
 * Approach (same first-party-cookie pattern as the theme): the visitor's choice
 * lives in a first-party, non-HttpOnly cookie so a Client Component can read and
 * write it without a server round-trip, and the root layout stays static (no
 * `cookies()` call). The banner only appears when no valid, current-version
 * consent record is present.
 */

export const CONSENT_COOKIE = "cookie_consent";
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 180; // 180 days

/**
 * Bump when the set of categories or their meaning changes: stored records from
 * an older version are treated as "no decision", so visitors are re-prompted.
 */
export const CONSENT_VERSION = 1;

/** Non-essential categories can be toggled; `necessary` is always granted. */
export const CONSENT_CATEGORIES = [
  {
    id: "necessary",
    title: "Strictly necessary",
    required: true,
    summary: "Always on",
    description:
      "Required for the site to function — authentication/session, security, load balancing, and remembering your cookie choices. These cannot be switched off.",
  },
  {
    id: "analytics",
    title: "Analytics",
    required: false,
    summary: "Usage measurement",
    description:
      "Help us understand how the product is used — pages visited, features clicked, and aggregate performance — so we can improve it. All data is aggregated.",
  },
  {
    id: "marketing",
    title: "Marketing",
    required: false,
    summary: "Advertising & attribution",
    description:
      "Used to measure campaign performance and show more relevant messaging, sometimes via third-party advertising partners across other sites.",
  },
] as const;

export type ConsentCategory = (typeof CONSENT_CATEGORIES)[number]["id"];

/** A concrete decision for every category. `necessary` is always `true`. */
export type ConsentState = Record<ConsentCategory, boolean>;

/** Fired on `window` (by the footer link) to open the preferences dialog. */
export const OPEN_PREFERENCES_EVENT = "nextstarter:open-cookie-preferences";
/** Fired on `window` after a decision is saved; `detail` is the `ConsentState`. */
export const CONSENT_CHANGE_EVENT = "nextstarter:consent-change";

/** Only necessary cookies (the "reject all" / pre-decision baseline). */
export function defaultConsent(): ConsentState {
  return { necessary: true, analytics: false, marketing: false };
}

/** Every category granted ("accept all"). */
export function fullConsent(): ConsentState {
  return { necessary: true, analytics: true, marketing: true };
}

type StoredConsent = {
  v: number;
  analytics: boolean;
  marketing: boolean;
  /** Epoch millis the decision was made (for auditing / expiry displays). */
  t: number;
};

/** Encode a decision for storage in the cookie (URL-encoded JSON). */
export function serializeConsent(state: ConsentState): string {
  const payload: StoredConsent = {
    v: CONSENT_VERSION,
    analytics: !!state.analytics,
    marketing: !!state.marketing,
    t: Date.now(),
  };
  return encodeURIComponent(JSON.stringify(payload));
}

/**
 * Decode a stored cookie value into a `ConsentState`, or `null` when it is
 * missing, malformed, or from a superseded `CONSENT_VERSION` (→ re-prompt).
 */
export function parseConsent(raw: string | undefined | null): ConsentState | null {
  if (!raw) return null;
  try {
    const decoded = JSON.parse(decodeURIComponent(raw)) as Partial<StoredConsent>;
    if (!decoded || typeof decoded !== "object") return null;
    if (decoded.v !== CONSENT_VERSION) return null;
    return {
      necessary: true,
      analytics: !!decoded.analytics,
      marketing: !!decoded.marketing,
    };
  } catch {
    return null;
  }
}
