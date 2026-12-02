import { useTranslation } from "react-i18next";

import type { Route } from "./+types/at-a-glance";
import { pageMeta } from "~/meta";

export function meta({ params }: Route.MetaArgs) {
  return pageMeta(params.lang, "at-a-glance/", "atAGlance");
}

// Layout draft. Will hold one printable page: a skill → evidence table where every row
// links to its proof, plus the key numbers (recomputed before launch).
export default function AtAGlance() {
  const { t } = useTranslation();
  return (
    <main id="main">
      <h1>{t("atAGlance.title")}</h1>
      <p className="placeholder">{t("placeholder")}</p>
    </main>
  );
}
