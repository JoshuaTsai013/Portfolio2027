import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";

import type { Route } from "./+types/at-a-glance";
import { pageMeta } from "~/meta";
import { GAME, isLang, pagePath, type Lang, type Note } from "~/site";

export function meta({ params }: Route.MetaArgs) {
  return pageMeta(params.lang, "at-a-glance/", "atAGlance");
}

// Proof for a row: a dev note, a feature block on the game page (anchor #feature-<id>),
// or a page that does not exist yet (shown as a marked placeholder, no link).
type Evidence = { note: Note } | { feature: string } | { pending: string };

// One row per skill. Every row must point at proof; the wording under atAGlance.rows.<id>
// only restates what the linked pages already say (N8: no new claims here).
const ROWS: { id: string; evidence: Evidence[] }[] = [
  { id: "systems", evidence: [{ note: "weapon-upgrades" }, { note: "plug-ins" }, { feature: "salvage" }] },
  { id: "pacing", evidence: [{ note: "route-pacing" }, { feature: "approach" }] },
  { id: "coop", evidence: [{ feature: "coop" }, { feature: "hangar" }, { note: "hammer" }] },
  { id: "weapons", evidence: [{ feature: "loadout" }, { feature: "intercept" }] },
  { id: "look", evidence: [{ feature: "look" }] },
  { id: "team", evidence: [{ pending: "team" }] },
];

function EvidenceLink({ item, lang }: { item: Evidence; lang: Lang }) {
  const { t } = useTranslation();
  if ("note" in item) {
    return (
      <Link to={pagePath(lang, `${GAME}/notes/${item.note}/`)}>
        {t("atAGlance.kindNote")}: {t(`notes.items.${item.note}.title`)}
      </Link>
    );
  }
  if ("feature" in item) {
    return (
      <Link to={`${pagePath(lang, `${GAME}/`)}#feature-${item.feature}`}>
        {t("atAGlance.kindFeature")}: {t(`game.features.${item.feature}.title`)}
      </Link>
    );
  }
  return <span className="placeholder">{t(`atAGlance.pending.${item.pending}`)}</span>;
}

// The one page written for recruiters: printable, plain text, a skill → evidence table.
// Numbers about the game are recomputed from the game repo right before launch, so they
// stay marked placeholders until then.
export default function AtAGlance() {
  const { t } = useTranslation();
  const { lang } = useParams();
  if (!isLang(lang)) return null;
  return (
    <main id="main" className="glance">
      <h1>{t("atAGlance.title")}</h1>
      <p className="prose">{t("atAGlance.intro")}</p>

      <section aria-labelledby="glance-skills">
        <h2 id="glance-skills">{t("atAGlance.skillsHeading")}</h2>
        <div className="table-wrap">
          <table className="evidence">
            <thead>
              <tr>
                <th scope="col">{t("atAGlance.colSkill")}</th>
                <th scope="col">{t("atAGlance.colShows")}</th>
                <th scope="col">{t("atAGlance.colEvidence")}</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ id, evidence }) => (
                <tr key={id}>
                  <th scope="row">{t(`atAGlance.rows.${id}.skill`)}</th>
                  <td>{t(`atAGlance.rows.${id}.shows`)}</td>
                  <td>
                    <ul>
                      {evidence.map((item, i) => (
                        <li key={i}>
                          <EvidenceLink item={item} lang={lang} />
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="glance-numbers">
        <h2 id="glance-numbers">{t("atAGlance.numbersHeading")}</h2>
        <p className="placeholder">{t("atAGlance.numbersPlaceholder")}</p>
      </section>

      <p className="more">
        <Link to={pagePath(lang, "about/")}>{t("atAGlance.aboutLink")}</Link>
      </p>
    </main>
  );
}
