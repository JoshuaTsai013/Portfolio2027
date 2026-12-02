import { Link } from "react-router";

import { HTML_LANG, LANGS, LANG_NAME, pagePath } from "~/site";
import { t } from "~/i18n/instance";

/** Shown for unknown paths. Both languages, since the path may not tell which one to use. */
export function NotFound() {
  return (
    <main className="not-found">
      {LANGS.map((lang) => (
        <section key={lang} lang={HTML_LANG[lang]}>
          <h1>{t(lang, "notFound.title")}</h1>
          <p>{t(lang, "notFound.body")}</p>
          <p>
            <Link to={pagePath(lang, "")}>
              {t(lang, "notFound.home")} ({LANG_NAME[lang]})
            </Link>
          </p>
        </section>
      ))}
    </main>
  );
}
