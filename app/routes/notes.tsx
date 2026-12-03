import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";

import type { Route } from "./+types/notes";
import { pageMeta } from "~/meta";
import { GAME, NOTES, isLang, pagePath } from "~/site";

export function meta({ params }: Route.MetaArgs) {
  return pageMeta(params.lang, `${GAME}/notes/`, "notes");
}

/** Dev notes index, newest first. */
export default function Notes() {
  const { t } = useTranslation();
  const { lang } = useParams();
  if (!isLang(lang)) return null;
  return (
    <main id="main">
      <h1>{t("notes.title")}</h1>
      <p className="prose">{t("notes.intro")}</p>
      <ol className="note-list" reversed>
        {[...NOTES].reverse().map((note) => (
          <li key={note}>
            <p className="label">
              {t(`notes.tags.${t(`notes.items.${note}.tag`)}`)} · {t(`notes.items.${note}.date`)}
            </p>
            <h2>
              <Link to={pagePath(lang, `${GAME}/notes/${note}/`)}>{t(`notes.items.${note}.title`)}</Link>
            </h2>
            <p>{t(`notes.items.${note}.description`)}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
