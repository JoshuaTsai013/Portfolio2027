import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";

import { LanguageSwitch } from "~/components/language";
import { pagePath, type Lang, type Page } from "~/site";

const NAV: { page: Page; key: string }[] = [
  { page: "", key: "nav.home" },
  { page: "skyfall/design/", key: "nav.design" },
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
              <NavLink to={pagePath(lang, page)} end={page === ""}>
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
