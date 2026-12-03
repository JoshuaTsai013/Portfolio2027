import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";

import type { Route } from "./+types/home";
import { pageMeta } from "~/meta";
import { GAME, isLang, pagePath } from "~/site";

export function meta({ params }: Route.MetaArgs) {
  return pageMeta(params.lang, "", "home");
}

// Layout draft: the hero video, a line about who I am and the entry points. The video
// and the copy come later.
export default function Home() {
  const { t } = useTranslation();
  const { lang } = useParams();
  if (!isLang(lang)) return null;
  const entries = [
    { key: "home.entryGame", to: pagePath(lang, `${GAME}/`) },
    { key: "home.entryNotes", to: pagePath(lang, `${GAME}/notes/`) },
    { key: "home.entryLab", to: null },
  ];
  return (
    <main id="main">
      <h1>{t("site.name")}</h1>
      <div className="slot slot-video" role="img" aria-label={t("home.heroPlaceholder")}>
        {t("home.heroPlaceholder")}
      </div>
      <section aria-labelledby="entries">
        <h2 id="entries">{t("home.entriesHeading")}</h2>
        <ul className="role-cards">
          {entries.map(({ key, to }) => (
            <li key={key} className="role-card">
              {to ? <Link to={to}>{t(key)}</Link> : <span>{t(key)} · {t("home.comingSoon")}</span>}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
