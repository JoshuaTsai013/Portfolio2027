import { Outlet, useParams } from "react-router";
import { I18nextProvider } from "react-i18next";

import { LanguageBanner } from "~/components/language";
import { NotFound } from "~/components/not-found";
import { SiteHeader } from "~/components/site-header";
import { getI18n } from "~/i18n/instance";
import { isLang } from "~/site";

/** Wraps every page of one language: its translations, header and language banner. */
export default function LangLayout() {
  const { lang } = useParams();
  if (!isLang(lang)) return <NotFound />;
  const i18n = getI18n(lang);
  return (
    <I18nextProvider i18n={i18n}>
      <a className="skip-link" href="#main">
        {i18n.t("site.skipToContent")}
      </a>
      <SiteHeader lang={lang} />
      <LanguageBanner lang={lang} />
      <Outlet />
    </I18nextProvider>
  );
}
