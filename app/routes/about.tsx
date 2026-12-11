import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";

import type { Route } from "./+types/about";
import { Content } from "~/content";
import { pageMeta } from "~/meta";
import { GAME, isLang, pagePath } from "~/site";

export function meta({ params }: Route.MetaArgs) {
  return pageMeta(params.lang, "about/", "about");
}

// Who I am, what I make, how I work, contact. Long text is paired MDX under
// content/about/; links that depend on routes stay here so a slug change cannot break them.
// The intro, the "how I work" text (including how much to say about working with AI) and
// the contact channel are the author's to write: see the [ask] items in BACKLOG.md.
export default function About() {
  const { t } = useTranslation();
  const { lang } = useParams();
  if (!isLang(lang)) return null;
  return (
    <main id="main">
      <h1>{t("about.title")}</h1>
      <div className="prose">
        <Content name="about/intro" lang={lang} />
      </div>

      <section aria-labelledby="about-work">
        <h2 id="about-work">{t("about.workHeading")}</h2>
        <ul className="role-cards">
          <li className="role-card">
            <Link to={pagePath(lang, `${GAME}/`)}>{t("game.name")}</Link>
            <p>{t("about.workGame")}</p>
          </li>
          <li className="role-card">
            <Link to={pagePath(lang, `${GAME}/notes/`)}>{t("notes.title")}</Link>
            <p>{t("about.workNotes")}</p>
          </li>
          <li className="role-card">
            <Link to={pagePath(lang, "at-a-glance/")}>{t("atAGlance.title")}</Link>
            <p>{t("about.workGlance")}</p>
          </li>
        </ul>
      </section>

      <section aria-labelledby="about-how">
        <h2 id="about-how">{t("about.howHeading")}</h2>
        <div className="prose">
          <Content name="about/how-i-work" lang={lang} />
        </div>
      </section>

      <section aria-labelledby="about-contact">
        <h2 id="about-contact">{t("about.contactHeading")}</h2>
        <p className="placeholder">{t("about.contactPlaceholder")}</p>
      </section>
    </main>
  );
}
