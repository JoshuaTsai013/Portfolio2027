import type { MetaDescriptor } from "react-router";

import { t } from "~/i18n/instance";
import { DEFAULT_LANG, HTML_LANG, LANGS, LAUNCHED, SITE_URL, isLang, pagePath, type Page } from "~/site";

/**
 * Title, description, canonical and hreflang alternates for one page in one language.
 * `key` is the page's section in the locale files (home, design, ...), which must have
 * `title` and `description`.
 */
export function pageMeta(langParam: string | undefined, page: Page, key: string): MetaDescriptor[] {
  const lang = isLang(langParam) ? langParam : DEFAULT_LANG;
  const url = (l: typeof lang) => SITE_URL + pagePath(l, page);
  return [
    { title: `${t(lang, `${key}.title`)} · ${t(lang, "site.name")}` },
    { name: "description", content: t(lang, `${key}.description`) },
    { tagName: "link", rel: "canonical", href: url(lang) },
    ...LANGS.map((l) => ({ tagName: "link" as const, rel: "alternate", hrefLang: HTML_LANG[l], href: url(l) })),
    { tagName: "link", rel: "alternate", hrefLang: "x-default", href: `${SITE_URL}/` },
    ...(LAUNCHED ? [] : [{ name: "robots", content: "noindex" }]),
  ];
}
