import type { Route } from "./+types/proto";
import { NotFound } from "~/components/not-found";
import {
  BOSS_LOADOUTS,
  HANGAR_STOPS,
  isProto,
  MECH_LOADOUTS,
  PROTO_TITLE,
  TAKEAPART_STEPS,
  TURNTABLE_WEAPONS,
  type Proto,
} from "~/proto/list";
import { ProtoPage, type Section } from "~/proto/page";

export function meta({ params }: Route.MetaArgs) {
  const title = isProto(params.name) ? PROTO_TITLE[params.name] : "404";
  return [{ title: `${title} · 3D 捲動原型` }, { name: "robots", content: "noindex" }];
}

const TODO = "這段的介紹文字待寫。";
const SYSTEM = "這個系統的介紹待寫。";

const MECH_STEP = ["拆開：機體、底盤和 4 把武器", "拆開時換底盤和武器", "組回去：第 2 組", "直接換成第 3 組"];
const BOSS_STEP = ["Boss：第 1 組掛載", "拆開 Boss", "換一組掛載", "組回去：第 2 組"];
const list = (l: Record<string, string>) => Object.entries(l).map(([slot, id]) => `${slot}: ${id}`).join("、");

const SECTIONS: Record<Proto, Section[]> = {
  hangar: HANGAR_STOPS.map((id, i) => ({ label: `第 ${i + 1} 站`, title: id, body: SYSTEM })),
  exploded: TAKEAPART_STEPS.map((step, i) => {
    const loadout = step.subject === "mech" ? MECH_LOADOUTS[step.loadout] : BOSS_LOADOUTS[step.loadout];
    const title = step.subject === "mech" ? MECH_STEP[i] : BOSS_STEP[i - MECH_STEP.length];
    return { label: step.subject === "mech" ? "玩家機甲" : "Boss", title, body: `${list(loadout)}。${TODO}` };
  }),
  turntable: TURNTABLE_WEAPONS.map((id, i) => ({ label: `第 ${i + 1} 把`, title: id, body: TODO })),
};

export default function ProtoRoute({ params }: Route.ComponentProps) {
  if (!isProto(params.name)) return <NotFound />;
  return <ProtoPage name={params.name} sections={SECTIONS[params.name]} />;
}
