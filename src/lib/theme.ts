/**
 * Theme constants shared by the server (root layout reads the cookie) and the
 * client (ThemeProvider writes it). Deliberately dependency-free — no
 * `next/headers`, no "use client" — so it is safe to import from either side.
 *
 * Approach (no next-themes): the user's preference lives in a first-party cookie.
 * The root layout reads it to set the initial `.dark` class server-side, an
 * inline script resolves `system` before paint (no flash), and ThemeProvider
 * keeps everything in sync on the client.
 */

export const THEME_COOKIE = "theme";
export const THEME_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];
export type ResolvedTheme = "light" | "dark";

export const DEFAULT_THEME: Theme = "system";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

/** Coerce an arbitrary cookie value into a valid Theme (falls back to default). */
export function parseTheme(value: string | undefined | null): Theme {
  return isTheme(value) ? value : DEFAULT_THEME;
}
