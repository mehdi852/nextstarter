import { DEFAULT_THEME, THEME_COOKIE } from "@/lib/theme";

/**
 * Blocking, inline no-flash script. Rendered as the first child of <body> so it
 * runs before the browser paints page content. The root layout already sets
 * `.dark` server-side for an explicit light/dark cookie; this script's job is to
 * resolve `system` (and the no-cookie case) against the OS preference without a
 * flash of the wrong theme.
 */
export function ThemeScript() {
  const script = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]*)/);var t=m?decodeURIComponent(m[1]):"${DEFAULT_THEME}";var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: script }} suppressHydrationWarning />;
}
