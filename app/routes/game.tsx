import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";

import type { Route } from "./+types/game";
import { Showcase } from "~/components/showcase/showcase";
import { pageMeta } from "~/meta";
import { GAME, isLang, pagePath } from "~/site";

export function meta({ params }: Route.MetaArgs) {
  return pageMeta(params.lang, `${GAME}/`, "game");
}

// Feature blocks, in page order. Each has label, title, body and media keys under
// game.features.<id> in the locale files. Only systems the game's docs mark playable.
const FEATURES = ["coop", "salvage", "boss", "loadout", "intercept", "approach", "hangar", "plugins", "look"] as const;

// The co-op game's page: what the game is and what you do in it. The reasoning behind
// the design lives in the dev notes, linked at the bottom.
export default function Game() {
  const { t } = useTranslation();
  const { lang } = useParams();
  if (!isLang(lang)) return null;
  return (
    <main id="main">
      <header className="game-intro">
        <h1>{t("game.name")}</h1>
        <p className="tagline">{t("game.tagline")}</p>
      </header>
      <Showcase />
      <div className="slot slot-video" role="img" aria-label={t("game.trailerPlaceholder")}>
        {t("game.trailerPlaceholder")}
      </div>
      <section aria-labelledby="features">
        <h2 id="features">{t("game.featuresHeading")}</h2>
        <ul className="features">
          {FEATURES.map((id) => (
            <li key={id} id={`feature-${id}`} className="feature">
              <div className="slot" role="img" aria-label={t(`game.features.${id}.media`)}>
                {t(`game.features.${id}.media`)}
              </div>
              <div className="feature-text">
                <p className="label feature-label">{t(`game.features.${id}.label`)}</p>
                <h3>{t(`game.features.${id}.title`)}</h3>
                <p>{t(`game.features.${id}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="history">
        <h2 id="history">{t("game.historyHeading")}</h2>
        <p className="placeholder">{t("placeholder")}</p>
      </section>
      <p className="more">
        <Link to={pagePath(lang, `${GAME}/notes/`)}>{t("game.notesLink")}</Link>
      </p>
    </main>
  );
}
