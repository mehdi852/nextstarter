"use client";

import { cn } from "@/lib/utils";
import { OPEN_PREFERENCES_EVENT } from "@/lib/consent";

/**
 * Reopens the cookie-preferences dialog from anywhere (footer, Cookie Policy).
 * It only dispatches a `window` event; the always-mounted `<CookieConsent>`
 * listens and opens the dialog — so this stays a tiny, styling-agnostic trigger.
 */
export function CookiePreferencesLink({
  className,
  children = "Cookie preferences",
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT))}
      className={cn(
        "text-left text-sm text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}
