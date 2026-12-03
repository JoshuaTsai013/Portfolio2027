import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";

import { LanguageSwitch } from "~/components/language";
import { GAME, pagePath, type Lang, type Page } from "~/site";

const NAV: { page: Page; key: string }[] = [
  { page: "", key: "nav.home" },
  { page: `${GAME}/`, key: "nav.game" },
  { page: `${GAME}/notes/`, key: "nav.notes" },
  { page: "about/", key: "nav.about" },
  { page: "at-a-glance/", key: "nav.atAGlance" },
];

export function SiteHeader({ lang }: { lang: Lang }) {
  const { t } = useTranslation();
  return (
    <header className="site-header">
      <nav aria-label={t("nav.label")}>
        <ul>
          {NAV.map(({ page, key }) => (
            <li key={page}>
              <NavLink to={pagePath(lang, page)} end={page === "" || page === `${GAME}/`}>
                {t(key)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <LanguageSwitch lang={lang} label={t("nav.language")} />
    </header>
  );
}
