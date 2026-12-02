import { useTranslation } from "react-i18next";

import type { Route } from "./+types/about";
import { pageMeta } from "~/meta";

export function meta({ params }: Route.MetaArgs) {
  return pageMeta(params.lang, "about/", "about");
}

// Layout draft. Will hold: who I am, how I work (including the AI collaboration note), contact.
export default function About() {
  const { t } = useTranslation();
  return (
    <main id="main">
      <h1>{t("about.title")}</h1>
      <p className="placeholder">{t("placeholder")}</p>
    </main>
  );
}
