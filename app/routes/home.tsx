import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";

import type { Route } from "./+types/home";
import { pageMeta } from "~/meta";
import { isLang, pagePath } from "~/site";

export function meta({ params }: Route.MetaArgs) {
  return pageMeta(params.lang, "", "home");
}

// Layout draft: slots only. The hero video, the numbers and the copy come later.
export default function Home() {
  const { t } = useTranslation();
  const { lang } = useParams();
  if (!isLang(lang)) return null;
  const roles = [
    { key: "home.roleDesign", to: pagePath(lang, "skyfall/design/") },
    { key: "home.roleTechArt", to: null },
    { key: "home.roleEngineering", to: null },
  ];
  return (
    <main id="main">
      <h1>{t("site.name")}</h1>
      <div className="slot slot-video" role="img" aria-label={t("home.heroPlaceholder")}>
        {t("home.heroPlaceholder")}
      </div>
      <section aria-labelledby="roles">
        <h2 id="roles">{t("home.rolesHeading")}</h2>
        <ul className="role-cards">
          {roles.map(({ key, to }) => (
            <li key={key} className="role-card">
              {to ? <Link to={to}>{t(key)}</Link> : <span>{t(key)} · {t("home.comingSoon")}</span>}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
