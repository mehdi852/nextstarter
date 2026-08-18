"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";

import {
  CONSENT_CATEGORIES,
  CONSENT_CHANGE_EVENT,
  CONSENT_COOKIE,
  CONSENT_MAX_AGE,
  OPEN_PREFERENCES_EVENT,
  defaultConsent,
  fullConsent,
  parseConsent,
  serializeConsent,
  type ConsentCategory,
  type ConsentState,
} from "@/lib/consent";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const emptySubscribe = () => () => {};

function readConsentCookie(): ConsentState | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`),
  );
  return parseConsent(match ? match[1] : null);
}

function writeConsentCookie(state: ConsentState): void {
  document.cookie = `${CONSENT_COOKIE}=${serializeConsent(
    state,
  )}; path=/; max-age=${CONSENT_MAX_AGE}; samesite=lax`;
  // Let analytics/marketing loaders react without a full reload.
  window.dispatchEvent(
    new CustomEvent<ConsentState>(CONSENT_CHANGE_EVENT, { detail: state }),
  );
}

/**
 * App-wide cookie-consent UI: a non-modal banner shown until the visitor makes a
 * choice, plus a granular preferences dialog reachable from the banner and the
 * footer "Cookie preferences" link. The decision is persisted in a first-party
 * cookie (see `src/lib/consent.ts`).
 *
 * Client-only rendering follows the same pattern as `Portal`: `useSyncExternalStore`
 * returns `false` on the server and the first hydration render (so nothing is
 * emitted and there is no mismatch), then `true` afterwards. The stored decision
 * is seeded from the cookie via lazy `useState` initializers, so the root layout
 * stays static (no server `cookies()` call).
 */
export function CookieConsent() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [decision, setDecision] = useState<ConsentState | null>(
    readConsentCookie,
  );
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [draft, setDraft] = useState<ConsentState>(
    () => readConsentCookie() ?? defaultConsent(),
  );

  // Reopen the dialog from the footer "Cookie preferences" link. setState here
  // runs inside the event callback (not synchronously in the effect body).
  useEffect(() => {
    const onOpen = () => {
      setDraft(readConsentCookie() ?? defaultConsent());
      setPrefsOpen(true);
    };
    window.addEventListener(OPEN_PREFERENCES_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, onOpen);
  }, []);

  const persist = useCallback((state: ConsentState) => {
    writeConsentCookie(state);
    setDecision(state);
    setDraft(state);
    setPrefsOpen(false);
  }, []);

  const acceptAll = useCallback(() => persist(fullConsent()), [persist]);
  const rejectAll = useCallback(() => persist(defaultConsent()), [persist]);
  const saveChoices = useCallback(
    () => persist({ ...draft, necessary: true }),
    [persist, draft],
  );

  const toggle = useCallback((id: ConsentCategory, value: boolean) => {
    setDraft((prev) => ({ ...prev, [id]: value }));
  }, []);

  if (!mounted) return null;

  const showBanner = decision === null && !prefsOpen;

  return (
    <>
      {showBanner ? (
        <section
          aria-label="Cookie consent"
          className="fixed inset-x-0 bottom-0 z-50 animate-slide-in-up p-3 sm:p-4"
        >
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 rounded-2xl border bg-card/95 p-5 text-card-foreground shadow-xl backdrop-blur supports-[backdrop-filter]:bg-card/85 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 sm:flex dark:bg-brand-500/15 dark:text-brand-300"
              >
                <Cookie className="size-5" />
              </span>
              <div className="space-y-1">
                <p className="font-display text-sm font-semibold tracking-tight">
                  We value your privacy
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                  We use cookies to run the site, remember your preferences, and
                  measure usage. Choose which categories to allow. Read our{" "}
                  <Link
                    href="/cookies"
                    className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
                  >
                    Cookie Policy
                  </Link>
                  .
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:ml-auto sm:flex-row sm:items-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPrefsOpen(true)}
              >
                Manage preferences
              </Button>
              <Button variant="outline" size="sm" onClick={rejectAll}>
                Reject all
              </Button>
              <Button size="sm" onClick={acceptAll}>
                Accept all
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      <Dialog open={prefsOpen} onOpenChange={setPrefsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Cookie preferences</DialogTitle>
            <DialogDescription>
              Manage how we use cookies. You can change these choices any time
              from the footer. See our{" "}
              <Link
                href="/cookies"
                className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
              >
                Cookie Policy
              </Link>{" "}
              for details.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {CONSENT_CATEGORIES.map((cat) => {
              const inputId = `consent-${cat.id}`;
              const checked = cat.required ? true : draft[cat.id];
              return (
                <div
                  key={cat.id}
                  className="flex items-start justify-between gap-4 rounded-lg border bg-muted/20 p-4"
                >
                  <div className="space-y-1">
                    <label
                      htmlFor={inputId}
                      className="flex items-center gap-2 text-sm font-medium"
                    >
                      {cat.title}
                      {cat.required ? (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">
                          {cat.summary}
                        </span>
                      ) : null}
                    </label>
                    <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
                      {cat.description}
                    </p>
                  </div>
                  <Switch
                    id={inputId}
                    checked={checked}
                    disabled={cat.required}
                    aria-label={cat.title}
                    onChange={(e) =>
                      cat.required ? undefined : toggle(cat.id, e.target.checked)
                    }
                  />
                </div>
              );
            })}
          </div>

          <DialogFooter className="sm:justify-between">
            <Button variant="ghost" size="sm" onClick={rejectAll}>
              Reject all
            </Button>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" size="sm" onClick={acceptAll}>
                Accept all
              </Button>
              <Button size="sm" onClick={saveChoices}>
                Save preferences
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
