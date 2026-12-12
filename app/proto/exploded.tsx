import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Box3, Group, Mesh, Object3D, Sphere, Vector3 } from "three";

import { Env } from "./env";
import { BOSS_LOADOUTS, MECH_CHASSIS, MECH_LOADOUTS, TAKEAPART_STEPS, type Step } from "./list";
import { readProgress } from "./scroll";
import { SURFACE, weaponSrc } from "./weapon";

// The player mech (Boxy) comes apart in 6 whole pieces: body, chassis and 4 weapons, and
// swaps chassis and weapons per loadout. Every socket faces +Z forward, +Y up, so parts go
// on with zero offset. The boss keeps its real mounts and comes apart part by part.
const BOXY_BODY = "/models/boxy/body.glb";
const chassisSrc = (id: string) => `/models/boxy/chassis_${id}.glb`;
const BOSS = "/models/boss/boss_ht.glb";
const bossWeaponSrc = (id: string) => `/models/boss/boss_ht_weapons/${id}.glb`;

const MECH_WEAPONS = [...new Set(MECH_LOADOUTS.flatMap(({ chassis: _, ...w }) => Object.values(w)))];
const BOSS_WEAPONS = [...new Set(BOSS_LOADOUTS.flatMap((l) => Object.values(l)))];
const URLS = [BOXY_BODY, ...MECH_CHASSIS.map(chassisSrc), BOSS, ...MECH_WEAPONS.map(weaponSrc), ...BOSS_WEAPONS.map(bossWeaponSrc)];

type Part = { node: Object3D; base: Vector3; offset: Vector3 };
type Option = { id: string; node: Object3D };
type Subject = { holder: Group; slots: { slot: string; options: Option[] }[]; parts: Part[] };

/** Where a part goes when taken apart: outwards from the centre, further for outer parts. */
function partFor(node: Object3D, centre: Vector3): Part {
  const away = centre.lengthSq() > 1e-6 ? centre.clone().normalize() : new Vector3(0, 1, 0);
  const target = centre.clone().addScaledVector(away, 0.45).addScaledVector(centre, 0.55);
  const parent = node.parent!;
  const from = parent.worldToLocal(centre.clone());
  const to = parent.worldToLocal(target);
  return { node, base: node.position.clone(), offset: to.sub(from) };
}

function build(
  model: Object3D,
  socket: (slot: string) => string,
  options: Record<string, string[]>,
  weapon: (id: string) => Object3D,
): Subject {
  const root = model.clone(true);
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(root, true);
  const radius = box.getBoundingSphere(new Sphere()).radius || 1;
  root.position.sub(box.getCenter(new Vector3()));
  const holder = new Group();
  holder.add(root);
  holder.scale.setScalar(0.85 / radius);
  holder.updateMatrixWorld(true);

  const parts: Part[] = [];
  root.traverse((child) => {
    if (child instanceof Mesh && child.parent) {
      parts.push(partFor(child, new Box3().setFromObject(child, true).getCenter(new Vector3())));
    }
  });
  const slots: Subject["slots"] = [];
  for (const [slot, ids] of Object.entries(options)) {
    const mount = root.getObjectByName(socket(slot));
    if (!mount) continue;
    const wrapper = new Group();
    mount.add(wrapper);
    const list = ids.map((id) => {
      const node = weapon(id).clone(true);
      node.scale.setScalar(0.0001);
      node.visible = false;
      wrapper.add(node);
      return { id, node };
    });
    slots.push({ slot, options: list });
    holder.updateMatrixWorld(true);
    parts.push(partFor(wrapper, mount.getWorldPosition(new Vector3())));
  }
  return { holder, slots, parts };
}

const CHASSIS_DROP = 0.2;
const BODY_LIFT = 0.35;

/** Boxy as 6 pieces: chassis (swapped per loadout), body, and 4 weapons on the body's sockets. */
function buildBoxy(
  body: Object3D,
  chassis: (id: string) => Object3D,
  options: Record<string, string[]>,
  weapon: (id: string) => Object3D,
): Subject {
  // Origin of the rig = the chassis's waist socket, where the body sits.
  const rig = new Group();
  const chassisGroup = new Group();
  rig.add(chassisGroup);
  const chassisOptions: Option[] = MECH_CHASSIS.map((id) => {
    const model = chassis(id).clone(true);
    model.updateMatrixWorld(true);
    const waist = model.getObjectByName("socket_Waist")?.getWorldPosition(new Vector3()) ?? new Vector3();
    model.position.sub(waist);
    const node = new Group();
    node.add(model);
    chassisGroup.add(node);
    return { id, node };
  });
  const upper = body.clone(true);
  rig.add(upper);

  // Centre and size on everything at full scale, then hide what each loadout swaps in.
  rig.updateMatrixWorld(true);
  const box = new Box3().setFromObject(rig, true);
  const radius = box.getBoundingSphere(new Sphere()).radius || 1;
  rig.position.copy(box.getCenter(new Vector3())).negate();
  const holder = new Group();
  holder.add(rig);
  holder.scale.setScalar(0.85 / radius);
  for (const o of chassisOptions) {
    o.node.scale.setScalar(0.0001);
    o.node.visible = false;
  }

  const parts: Part[] = [
    { node: chassisGroup, base: new Vector3(), offset: new Vector3(0, -CHASSIS_DROP, 0) },
    { node: upper, base: upper.position.clone(), offset: new Vector3(0, BODY_LIFT, 0) },
  ];
  const slots: Subject["slots"] = [{ slot: "chassis", options: chassisOptions }];
  for (const [slot, ids] of Object.entries(options)) {
    if (slot === "chassis") continue;
    const socket = upper.getObjectByName(`socket_${slot}`);
    if (!socket) continue;
    const side = Math.sign(socket.getWorldPosition(new Vector3()).x) || 1;
    const wrapper = new Group();
    socket.add(wrapper);
    const list = ids.map((id) => {
      const node = weapon(id).clone(true);
      node.scale.setScalar(0.0001);
      node.visible = false;
      wrapper.add(node);
      return { id, node };
    });
    slots.push({ slot, options: list });
    const offset = slot.startsWith("Back") ? new Vector3(side * 0.3, 0.45, -0.1) : new Vector3(side * 0.5, -0.05, 0.3);
    parts.push({ node: wrapper, base: new Vector3(), offset });
  }
  return { holder, slots, parts };
}

function optionsFor(loadouts: Record<string, string>[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const l of loadouts) for (const [slot, id] of Object.entries(l)) out[slot] = [...new Set([...(out[slot] ?? []), id])];
  return out;
}

const damp = (from: number, to: number, k: number) => from + (to - from) * k;

/** Applies one frame: how present the subject is, how far apart, and which weapons show. */
function pose(subject: Subject, loadout: Record<string, string>, presence: number, outer: Group | null, apart: number, k: number) {
  if (outer) {
    outer.scale.setScalar(Math.max(presence, 0.0001));
    outer.visible = presence > 0.01;
  }
  for (const part of subject.parts) part.node.position.copy(part.base).addScaledVector(part.offset, apart);
  for (const { slot, options } of subject.slots) {
    for (const o of options) {
      const s = damp(o.node.scale.x, o.id === loadout[slot] ? 1 : 0, Math.min(1, k * 1.6));
      o.node.scale.setScalar(Math.max(s, 0.0001));
      o.node.visible = s > 0.01;
    }
  }
}

function TakeApart() {
  const gltfs = useGLTF(URLS);
  const { mech, boss } = useMemo(() => {
    const byUrl = new Map(URLS.map((url, i) => [url, gltfs[i].scene]));
    const mechWeapon = (id: string) => {
      const copy = byUrl.get(weaponSrc(id))!.clone(true);
      copy.traverse((c) => {
        if (c instanceof Mesh) c.material = SURFACE;
      });
      return copy;
    };
    return {
      mech: buildBoxy(
        byUrl.get(BOXY_BODY)!,
        (id) => byUrl.get(chassisSrc(id))!,
        optionsFor(MECH_LOADOUTS),
        mechWeapon,
      ),
      boss: build(byUrl.get(BOSS)!, (s) => `hp_${s}`, optionsFor(BOSS_LOADOUTS), (id) => byUrl.get(bossWeaponSrc(id))!),
    };
  }, [gltfs]);

  const mechOuter = useRef<Group>(null);
  const bossOuter = useRef<Group>(null);
  const state = useRef({ apart: 0, mech: 1, boss: 0, angle: 0, mechLoadout: 0, bossLoadout: 0 });

  useFrame(({ camera }, delta) => {
    const p = readProgress();
    // Section 0 is the intro (the mech, assembled); section k shows TAKEAPART_STEPS[k - 1].
    const k = Math.round(p * TAKEAPART_STEPS.length);
    const step: Step = k === 0 ? { subject: "mech", loadout: 0, apart: false } : TAKEAPART_STEPS[k - 1];
    const st = state.current;
    const f = 1 - Math.exp(-delta * 5);
    st.apart = damp(st.apart, step.apart ? 1 : 0, f);
    st.mech = damp(st.mech, step.subject === "mech" ? 1 : 0, f);
    st.boss = damp(st.boss, step.subject === "boss" ? 1 : 0, f);
    if (step.subject === "mech") st.mechLoadout = step.loadout;
    else st.bossLoadout = step.loadout;

    pose(mech, MECH_LOADOUTS[st.mechLoadout], st.mech, mechOuter.current, st.apart, f);
    pose(boss, BOSS_LOADOUTS[st.bossLoadout], st.boss, bossOuter.current, st.apart, f);

    st.angle += delta * 0.12;
    const angle = 0.7 + p * Math.PI * 1.2 + st.angle;
    const distance = 3.2 + st.apart * 1.6;
    camera.position.set(Math.sin(angle) * distance, 0.9 + st.apart * 0.5, Math.cos(angle) * distance);
    camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <group ref={mechOuter}>
        <primitive object={mech.holder} />
      </group>
      <group ref={bossOuter} scale={0.0001} visible={false}>
        <primitive object={boss.holder} />
      </group>
    </>
  );
}

export default function ExplodedScene() {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [2.5, 1, 2.5], fov: 40 }}>
      <color attach="background" args={["#15120d"]} />
      <Env />
      <hemisphereLight args={["#e9e3d6", "#15120d", 0.5]} />
      <directionalLight position={[4, 6, 3]} intensity={1.5} />
      <directionalLight position={[-4, 2, -3]} intensity={0.6} color="#ffb000" />
      <TakeApart />
      <gridHelper args={[8, 16, "#a87400", "#3a352c"]} position={[0, -1.1, 0]} />
    </Canvas>
  );
}
