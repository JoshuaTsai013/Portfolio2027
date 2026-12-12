import { Suspense, lazy, useEffect, useSyncExternalStore, type ComponentType } from "react";

import { noSubscribe, support } from "~/components/showcase/showcase";
import type { Proto } from "./list";
import { PROTO_TITLE } from "./list";
import { trackScroll } from "./scroll";

const SCENES: Record<Proto, React.LazyExoticComponent<ComponentType>> = {
  hangar: lazy(() => import("./hangar")),
  exploded: lazy(() => import("./exploded")),
  turntable: lazy(() => import("./turntable")),
};

export type Section = { label: string; title: string; body: string };

/**
 * A full-screen 3D scene fixed behind text sections of one screen each. Scrolling moves the
 * scene: section k sits on screen when the scroll progress is k / (sections + 1 - 1).
 */
export function ProtoPage({ name, sections }: { name: Proto; sections: Section[] }) {
  const state = useSyncExternalStore(noSubscribe, support, () => "pending" as const);
  const Scene = SCENES[name];
  useEffect(() => trackScroll(), []);

  return (
    <main className="proto">
      <div className="proto-canvas" aria-hidden="true">
        {state === "on" ? (
          <Suspense fallback={<p className="proto-status">載入中…</p>}>
            <Scene />
          </Suspense>
        ) : (
          <p className="proto-status">{state === "off" ? "這台裝置不跑 3D。" : "載入中…"}</p>
        )}
      </div>
      <header className="proto-section proto-intro">
        <div className="proto-card">
          <p className="label">
            <a href="/proto/">← 原型列表</a>
          </p>
          <h1>{PROTO_TITLE[name]}</h1>
          <p>粗略原型，往下捲看看。方塊和文字都是暫時的。</p>
        </div>
      </header>
      {sections.map((section, i) => (
        <section className="proto-section" key={i}>
          <div className="proto-card">
            <p className="label">{section.label}</p>
            <h2>{section.title}</h2>
            <p>{section.body}</p>
          </div>
        </section>
      ))}
    </main>
  );
}
