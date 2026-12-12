import { useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Vector3 } from "three";

import { Env } from "./env";
import { HANGAR_STOPS } from "./list";
import { readProgress, settle } from "./scroll";
import { applyGameMaterials } from "./materials";

// The real hangar (hangar.glb). Its anchors give each system's camera spot (cam_<id>) and
// what to look at (interact_<id>); the tour flies between them in an arc over the floor.
const HANGAR = "/models/hangar/hangar.glb";
const MECH = "/models/mech/player.glb";
const SQUAD = ["stand_Squad1", "stand_Squad2", "stand_Squad3", "stand_Squad4"];

type Stop = { cam: Vector3; look: Vector3 };
const OVERVIEW: Stop = { cam: new Vector3(0, 9, 11), look: new Vector3(0, 1, -16) };

const pos = new Vector3();
const look = new Vector3();
const lookNow = OVERVIEW.look.clone();

function Tour() {
  const [hangar, mech] = useGLTF([HANGAR, MECH]);
  const { stops, squad } = useMemo(() => {
    const scene = applyGameMaterials(hangar.scene);
    applyGameMaterials(mech.scene);
    scene.updateMatrixWorld(true);
    const at = (name: string) => scene.getObjectByName(name)?.getWorldPosition(new Vector3());
    const list: Stop[] = [OVERVIEW];
    for (const id of HANGAR_STOPS) {
      const cam = at(`cam_${id}`);
      let target = at(`interact_${id}`);
      if (!target && id === "Launch") {
        const a = at("stand_Launch2");
        const b = at("stand_Launch3");
        if (a && b) target = a.add(b).multiplyScalar(0.5).setY(1.5);
      }
      if (cam && target) list.push({ cam, look: target });
    }
    const mechs = SQUAD.flatMap((name) => {
      const spot = at(name);
      if (!spot) return [];
      const copy = mech.scene.clone(true);
      copy.position.copy(spot);
      return [copy];
    });
    return { stops: list, squad: mechs };
  }, [hangar, mech]);

  useFrame((state, delta) => {
    const s = readProgress() * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(s));
    const t = settle(s - i, 0.2);
    const a = stops[i];
    const b = stops[i + 1];
    // Rise between stops so the camera passes over racks and benches, not through them.
    const lift = Math.min(5, a.cam.distanceTo(b.cam) * 0.25) * Math.sin(Math.PI * t);
    pos.lerpVectors(a.cam, b.cam, t);
    pos.y = Math.min(13, pos.y + lift);
    look.lerpVectors(a.look, b.look, t);
    const k = 1 - Math.exp(-delta * 5);
    state.camera.position.lerp(pos, k);
    lookNow.lerp(look, k);
    state.camera.lookAt(lookNow);
  });

  return (
    <>
      <primitive object={hangar.scene} />
      {squad.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
}

export default function HangarScene() {
  return (
    <Canvas dpr={[1, 1.25]} camera={{ position: OVERVIEW.cam.toArray(), fov: 55, near: 0.1, far: 150 }}>
      <color attach="background" args={["#15120d"]} />
      <fog attach="fog" args={["#15120d", 25, 80]} />
      <Env intensity={0.7} />
      <hemisphereLight args={["#e9e3d6", "#15120d", 0.6]} />
      <directionalLight position={[10, 20, 8]} intensity={0.8} />
      <Tour />
    </Canvas>
  );
}
