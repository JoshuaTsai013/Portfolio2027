import { useSyncExternalStore } from "react";
import { Link, useLocation } from "react-router";

import { getI18n } from "~/i18n/instance";
import { HTML_LANG, LANGS, LANG_NAME, switchLang, type Lang } from "~/site";

// A visitor's explicit language choice, kept per browser. Once set, the banner stays away.
const CHOICE_KEY = "lang-choice";
const CHOICE_EVENT = "lang-choice-change";

export function rememberLang(lang: Lang) {
  try {
    localStorage.setItem(CHOICE_KEY, lang);
  } catch {
    // Storage blocked (private mode): the banner just shows again next visit.
  }
  window.dispatchEvent(new Event(CHOICE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHOICE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHOICE_EVENT, onChange);
  };
}

/** The language to suggest, or null once the visitor has chosen one. Client only. */
function suggestedLang(): Lang | null {
  try {
    if (localStorage.getItem(CHOICE_KEY)) return null;
  } catch {
    return null;
  }
  const first = (navigator.languages?.[0] ?? navigator.language ?? "").toLowerCase();
  return first.startsWith("zh") ? "zh-tw" : "en";
}

/**
 * Offers the other language when the browser prefers it. Never redirects: the visitor
 * decides (CLAUDE.md URL scheme). Renders nothing during prerender (server snapshot null),
 * so the static HTML is the same for everyone.
 */
export function LanguageBanner({ lang }: { lang: Lang }) {
  const { pathname } = useLocation();
  const suggested = useSyncExternalStore(subscribe, suggestedLang, () => null);
  if (!suggested || suggested === lang) return null;
  const t = getI18n(suggested).t;
  return (
    <aside className="lang-banner" lang={HTML_LANG[suggested]}>
      <span>{t("banner.offer")}</span>
      <Link to={switchLang(pathname, suggested)} onClick={() => rememberLang(suggested)}>
        {t("banner.switch")}
      </Link>
      <button type="button" onClick={() => rememberLang(lang)}>
        {t("banner.dismiss")}
      </button>
    </aside>
  );
}

/** Links to the current page in every other language. */
export function LanguageSwitch({ lang, label }: { lang: Lang; label: string }) {
  const { pathname } = useLocation();
  return (
    <nav className="lang-switch" aria-label={label}>
      {LANGS.filter((l) => l !== lang).map((l) => (
        <Link key={l} to={switchLang(pathname, l)} lang={HTML_LANG[l]} hrefLang={HTML_LANG[l]} onClick={() => rememberLang(l)}>
          {LANG_NAME[l]}
        </Link>
      ))}
    </nav>
  );
}
