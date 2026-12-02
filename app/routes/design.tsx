import { useParams } from "react-router";
import { useTranslation } from "react-i18next";

import type { Route } from "./+types/design";
import { Content } from "~/content";
import { pageMeta } from "~/meta";
import { isLang } from "~/site";

export function meta({ params }: Route.MetaArgs) {
  return pageMeta(params.lang, "skyfall/design/", "design");
}

// Layout draft for the game design role page. Sections follow the plan: intro, the loop,
// decision cards, then playtests and what changed after them.
export default function Design() {
  const { t } = useTranslation();
  const { lang } = useParams();
  if (!isLang(lang)) return null;
  return (
    <main id="main">
      <h1>{t("design.title")}</h1>
      <div className="prose">
        <Content name="design/intro" lang={lang} />
      </div>
      <section aria-labelledby="loop">
        <h2 id="loop">{t("design.loopHeading")}</h2>
        <div className="slot" role="img" aria-label={t("design.loopPlaceholder")}>
          {t("design.loopPlaceholder")}
        </div>
      </section>
      <section aria-labelledby="decisions">
        <h2 id="decisions">{t("design.decisionsHeading")}</h2>
        <p className="placeholder">{t("placeholder")}</p>
      </section>
      <section aria-labelledby="playtests">
        <h2 id="playtests">{t("design.playtestsHeading")}</h2>
        <p className="placeholder">{t("placeholder")}</p>
      </section>
    </main>
  );
}
