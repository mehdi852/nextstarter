"use client";

import { useSyncExternalStore } from "react";

import { formatDate } from "@/lib/utils";

/**
 * Hydration-safe relative timestamp ("2h ago").
 *
 * The current time is read via `useSyncExternalStore` (subscribing to a 1-minute
 * ticker) — the lint-blessed way to sync with an external clock, so there is no
 * `setState`-in-effect. The server snapshot is a stable sentinel (`0`) so both
 * SSR and the first client render show the absolute date (no hydration
 * mismatch); after hydration the store yields the real minute bucket and we
 * switch to the live relative label.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

function subscribe(callback: () => void): () => void {
  const id = setInterval(callback, MINUTE);
  return () => clearInterval(id);
}

// Minute-bucketed so the snapshot is stable between ticks (a requirement of
// useSyncExternalStore) and changes about once per minute.
function getSnapshot(): number {
  return Math.floor(Date.now() / MINUTE);
}

function getServerSnapshot(): number {
  return 0;
}

function absolute(iso: string): string {
  return formatDate(iso, { month: "short", day: "numeric", year: "numeric" });
}

function relative(iso: string, now: number): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = then - now; // negative = in the past
  const abs = Math.abs(diff);
  if (abs < MINUTE) return "just now";

  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (abs < HOUR) return rtf.format(Math.round(diff / MINUTE), "minute");
  if (abs < DAY) return rtf.format(Math.round(diff / HOUR), "hour");
  if (abs < WEEK) return rtf.format(Math.round(diff / DAY), "day");
  return absolute(iso);
}

export function RelativeTime({
  iso,
  className,
}: {
  iso: string;
  className?: string;
}) {
  const bucket = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const label = bucket === 0 ? absolute(iso) : relative(iso, bucket * MINUTE);

  return (
    <time dateTime={iso} title={absolute(iso)} className={className}>
      {label}
    </time>
  );
}
