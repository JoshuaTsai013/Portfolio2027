// Languages and pages: the one list that routes, prerendering, navigation and hreflang read.
// URLs are public identity (CLAUDE.md invariants): add pages freely, never rename one without a redirect.

export const LANGS = ["zh-tw", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** Where `/` sends visitors (a 302 in public/_redirects; keep the two in step). */
export const DEFAULT_LANG: Lang = "zh-tw";

export const HTML_LANG: Record<Lang, string> = { "zh-tw": "zh-Hant-TW", en: "en" };

/** Each language's name written in that language, for the switcher. */
export const LANG_NAME: Record<Lang, string> = { "zh-tw": "繁體中文", en: "English" };

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGS as readonly string[]).includes(value);
}

/**
 * Pages that exist in every language, as paths under the language prefix. "" is the
 * language's home. Every path ends with "/" so links match the prerendered folders.
 */
export const PAGES = ["", "skyfall/design/", "about/", "at-a-glance/"] as const;
export type Page = (typeof PAGES)[number];

export function pagePath(lang: Lang, page: Page): string {
  return `/${lang}/${page}`;
}

/** The same page in another language: swaps the first path segment. */
export function switchLang(pathname: string, to: Lang): string {
  const rest = pathname.replace(/^\/[^/]+/, "");
  return `/${to}${rest || "/"}`;
}

/**
 * Until the site is ready, every page says `noindex` so search engines do not index
 * placeholder pages from preview or early production deploys. Flip at launch.
 */
export const LAUNCHED = false;

/**
 * Absolute origin for canonical and hreflang URLs, set at build time once the domain
 * is known (VITE_SITE_URL=https://example.com npm run build). Empty means root-relative
 * URLs. Optional chaining: react-router.config.ts imports this file outside Vite's env.
 */
export const SITE_URL = String(import.meta.env?.VITE_SITE_URL ?? "").replace(/\/$/, "");
