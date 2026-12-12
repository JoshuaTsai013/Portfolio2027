import type { Route } from "./+types/proto";
import { NotFound } from "~/components/not-found";
import { EXPLODED_WEAPON, HANGAR_WEAPONS, isProto, PROTO_TITLE, TURNTABLE_WEAPONS, type Proto } from "~/proto/list";
import { ProtoPage, type Section } from "~/proto/page";

export function meta({ params }: Route.MetaArgs) {
  const title = isProto(params.name) ? PROTO_TITLE[params.name] : "404";
  return [{ title: `${title} · 3D 捲動原型` }, { name: "robots", content: "noindex" }];
}

const TODO = "這段的介紹文字待寫。";

const SECTIONS: Record<Proto, Section[]> = {
  hangar: [
    ...HANGAR_WEAPONS.map((id, i) => ({ label: `展示位 ${i + 1}`, title: id, body: TODO })),
    { label: "盡頭", title: "回頭看整條機庫", body: "最後一段可以接到遊戲頁或作品列表。" },
  ],
  exploded: [
    { label: "第 1 段", title: `組好的 ${EXPLODED_WEAPON}`, body: TODO },
    { label: "第 2 段", title: "零件開始散開", body: TODO },
    { label: "第 3 段", title: "全部散開", body: "每散開一層，可以介紹一項。" },
    { label: "第 4 段", title: "開始組回去", body: TODO },
    { label: "第 5 段", title: "組回原樣", body: TODO },
  ],
  turntable: TURNTABLE_WEAPONS.map((id, i) => ({ label: `第 ${i + 1} 把`, title: id, body: TODO })),
};

export default function ProtoRoute({ params }: Route.ComponentProps) {
  if (!isProto(params.name)) return <NotFound />;
  return <ProtoPage name={params.name} sections={SECTIONS[params.name]} />;
}
