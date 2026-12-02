import { Link } from "react-router";

import type { Route } from "./+types/language-root";
import { DEFAULT_LANG, HTML_LANG, LANGS, LANG_NAME, SITE_URL, pagePath } from "~/site";

// `/` has no content of its own. Cloudflare's public/_redirects sends it to the default
// language with a 302; this page is the fallback when that rule does not run (local
// preview, other hosts): an instant meta refresh plus plain links to each language.
export function meta(_: Route.MetaArgs) {
  return [
    { title: "Portfolio" },
    { httpEquiv: "refresh", content: `0; url=${pagePath(DEFAULT_LANG, "")}` },
    { name: "robots", content: "noindex" },
    ...LANGS.map((l) => ({ tagName: "link" as const, rel: "alternate", hrefLang: HTML_LANG[l], href: SITE_URL + pagePath(l, "") })),
  ];
}

export default function LanguageRoot() {
  return (
    <main className="language-root">
      <ul>
        {LANGS.map((l) => (
          <li key={l} lang={HTML_LANG[l]}>
            <Link to={pagePath(l, "")}>{LANG_NAME[l]}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
