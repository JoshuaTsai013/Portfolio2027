import { Suspense, lazy, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import { SHOWCASE_MODELS } from "./config";

// three.js and React Three Fiber load only in the browser, in their own chunk, so pages
// without the showcase and the prerendered HTML stay free of them.
const Scene = lazy(() => import("./scene"));

type Support = "pending" | "on" | "off";

let cached: Support | null = null;

/**
 * Whether this device should get live 3D. No WebGL2, or a browser reporting 2 GB of memory
 * or less, gets the static frame instead (CLAUDE.md: low-end GPUs must still get a working
 * page). Computed once per page load.
 */
export function support(): Support {
  if (cached) return cached;
  let on: boolean;
  try {
    on = !!document.createElement("canvas").getContext("webgl2");
  } catch {
    on = false;
  }
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (memory !== undefined && memory <= 2) on = false;
  cached = on ? "on" : "off";
  return cached;
}

export const noSubscribe = () => () => {};

function reducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * The game page's model viewer: a turntable in a CRT frame that visitors can rotate and
 * zoom, with a picker for the hand-modeled weapons and a wireframe toggle. Picker labels
 * are the game's weapon ids until display names are decided (BACKLOG [ask]). Prerendered HTML shows the frame with a text caption;
 * the 3D scene replaces it after load on capable devices.
 */
export function Showcase() {
  const { t } = useTranslation();
  const state = useSyncExternalStore(noSubscribe, support, () => "pending" as Support);
  const still = useSyncExternalStore(noSubscribe, reducedMotion, () => true);
  const [wireframe, setWireframe] = useState(false);
  const [current, setCurrent] = useState(0);
  const model = SHOWCASE_MODELS[current];
  const standIn = !model;
  const message = state === "off" ? t("game.showcase.off") : t("game.showcase.loading");

  return (
    <section className="showcase" aria-label={t("game.showcase.label")}>
      <div className="slot slot-model">
        {state === "on" ? (
          <Suspense fallback={<p className="showcase-status">{message}</p>}>
            <Scene src={model?.src ?? null} wireframe={wireframe} spin={!still} />
          </Suspense>
        ) : (
          <p className="showcase-status">{message}</p>
        )}
      </div>
      {state === "on" && SHOWCASE_MODELS.length > 1 && (
        <ul className="showcase-picker" aria-label={t("game.showcase.pick")}>
          {SHOWCASE_MODELS.map(({ id }, i) => (
            <li key={id}>
              <button type="button" aria-pressed={i === current} onClick={() => setCurrent(i)}>
                {id}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="showcase-bar">
        <p className="label">{standIn ? t("game.showcase.standIn") : t("game.showcase.hint")}</p>
        {state === "on" && (
          <button type="button" aria-pressed={wireframe} onClick={() => setWireframe((w) => !w)}>
            {t("game.showcase.wireframe")}
          </button>
        )}
      </div>
    </section>
  );
}
