import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";

import type { Route } from "./+types/note";
import { NotFound } from "~/components/not-found";
import { Content } from "~/content";
import { pageMeta } from "~/meta";
import { GAME, isLang, isNote, pagePath } from "~/site";

export function meta({ params }: Route.MetaArgs) {
  if (!isNote(params.note)) return [{ title: "404" }];
  return pageMeta(params.lang, `${GAME}/notes/${params.note}/`, `notes.items.${params.note}`);
}

/** One dev note: tag, date and status, title, a media slot, then its MDX body. */
export default function NotePage() {
  const { t } = useTranslation();
  const { lang, note } = useParams();
  if (!isLang(lang)) return null;
  if (!isNote(note)) return <NotFound />;
  const key = `notes.items.${note}`;
  return (
    <main id="main">
      <article className="note">
        <p className="label note-meta">
          <span>{t(`notes.tags.${t(`${key}.tag`)}`)}</span>
          <span>{t(`${key}.date`)}</span>
          <span className="status">{t(`${key}.status`)}</span>
        </p>
        <h1>{t(`${key}.title`)}</h1>
        <div className="slot slot-video" role="img" aria-label={t(`${key}.media`)}>
          {t(`${key}.media`)}
        </div>
        <div className="prose">
          <Content name={`notes/${note}`} lang={lang} />
        </div>
      </article>
      <p className="more">
        <Link to={pagePath(lang, `${GAME}/notes/`)}>{t("notes.backToNotes")}</Link> ·{" "}
        <Link to={pagePath(lang, `${GAME}/`)}>{t("notes.backToGame")}</Link>
      </p>
    </main>
  );
}
