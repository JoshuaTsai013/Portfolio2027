import spec from "../../tools/models/weapons.json";

// Scroll-driven 3D prototypes on the dev branch: rough sketches for choosing the site's
// direction, not site content. They live outside the language prefix, in Chinese only,
// and say noindex. Delete them (and their routes) once a direction is chosen.
export const PROTOS = ["hangar", "exploded", "turntable"] as const;
export type Proto = (typeof PROTOS)[number];

export function isProto(value: unknown): value is Proto {
  return typeof value === "string" && (PROTOS as readonly string[]).includes(value);
}

export const PROTO_TITLE: Record<Proto, string> = {
  hangar: "機庫鏡頭",
  exploded: "拆解組裝",
  turntable: "轉台展示",
};

export const PROTO_SUMMARY: Record<Proto, string> = {
  hangar: "捲動時鏡頭在機庫裡往前推，每一段停在一個展示位。",
  exploded: "一把武器停在中間，捲動時零件散開再組回去。",
  turntable: "模型固定在一側轉，捲到哪一段就換哪一把。",
};

// Which weapons each prototype uses (ids from tools/models/weapons.json).
export const HANGAR_WEAPONS = ["smg", "gatling6", "sniper_pod", "missile_homing"];
export const EXPLODED_WEAPON = "gatling6";
export const TURNTABLE_WEAPONS: readonly string[] = spec.weapons;
