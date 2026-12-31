/**
 * Inline theme initializer for the root layout. It runs before hydration,
 * reads `localStorage.theme` (or the system preference) and applies the
 * correct `class`/`color-scheme` so the root 404 boundary — which is rendered
 * outside the next-intl `AppProviders` tree — does not flash the wrong theme.
 * Kept as a server component so no client JS is shipped for it.
 */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("theme")||"system";var r=t==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;var h=document.documentElement;h.classList.remove("light","dark");h.classList.add(r);h.style.colorScheme=r;}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}
