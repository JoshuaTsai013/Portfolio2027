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
  hangar: "機庫導覽",
  exploded: "拆解組裝",
  turntable: "轉台展示",
};

export const PROTO_SUMMARY: Record<Proto, string> = {
  hangar: "用真的機庫模型，捲動時鏡頭一站一站走過機庫裡的各個系統。",
  exploded: "玩家機甲和 Boss 拆開、換武器、再組回去，看不同的組合。",
  turntable: "武器固定在一側轉，捲到哪一段就換哪一把。（第一版，沒有換真模型）",
};

// Hangar tour stops: anchor names in hangar.glb (cam_<id> looks at interact_<id>).
export const HANGAR_STOPS = ["Rack1", "Upgrade", "Plugin", "Terminal", "Launch", "Fab", "Workshop", "Table"];

// Take-apart loadouts. Rule from the user: every muzzle points forward; hand weapons hang
// below a connector on top and attach straight to the hand; pod weapons sit on a connector
// underneath, on the back socket. Hand/pod classes are from the user's weapon design overview
// (2026-11-17), which also lists hand and pod weapons that have no web model yet.
export const HAND_WEAPONS = ["smg", "dmr_index2", "gatling6"];
export const POD_WEAPONS = ["flak", "mg_gatling3", "missile_homing", "sniper_pod"];
// The mech is Boxy: one body (boxy/body.glb) on one of three chassis (boxy/chassis_<id>.glb).
export const MECH_CHASSIS = ["legs", "track_a", "track_b"] as const;
export const MECH_SLOTS = ["chassis", "WeaponL", "WeaponR", "BackL", "BackR"] as const;
export type MechSlot = (typeof MECH_SLOTS)[number];
export const MECH_LOADOUTS: Record<MechSlot, string>[] = [
  { chassis: "legs", WeaponL: "gatling6", WeaponR: "dmr_index2", BackL: "missile_homing", BackR: "sniper_pod" },
  { chassis: "track_a", WeaponL: "smg", WeaponR: "gatling6", BackL: "flak", BackR: "mg_gatling3" },
  { chassis: "track_b", WeaponL: "dmr_index2", WeaponR: "smg", BackL: "missile_homing", BackR: "missile_homing" },
];

// Boss mounts: hp_<slot> in boss_ht.glb; each weapon package lists the slots it fits.
export const BOSS_SLOTS = ["Main", "Chest", "FrontL", "FrontR", "Top1", "Top2"] as const;
export type BossSlot = (typeof BOSS_SLOTS)[number];
export const BOSS_LOADOUTS: Record<BossSlot, string>[] = [
  { Main: "tricannon_M", Chest: "domegun_C", FrontL: "autogun_FL", FrontR: "autogun_FR", Top1: "minigunFlat_T1", Top2: "AAgun_T2" },
  { Main: "tricannon_M", Chest: "domegun_C", FrontL: "autogunDome_FL", FrontR: "autogunDome_FR", Top1: "missile_T1", Top2: "missile_T2" },
];

// One entry per scroll section after the intro: what is on screen and how far apart.
export type Step = { subject: "mech" | "boss"; loadout: number; apart: boolean };
export const TAKEAPART_STEPS: Step[] = [
  { subject: "mech", loadout: 0, apart: true },
  { subject: "mech", loadout: 1, apart: true },
  { subject: "mech", loadout: 1, apart: false },
  { subject: "mech", loadout: 2, apart: false },
  { subject: "boss", loadout: 0, apart: false },
  { subject: "boss", loadout: 0, apart: true },
  { subject: "boss", loadout: 1, apart: true },
  { subject: "boss", loadout: 1, apart: false },
];

export const TURNTABLE_WEAPONS: readonly string[] = spec.weapons;
