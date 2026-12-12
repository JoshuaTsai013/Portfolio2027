import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Box3, Group, Mesh, Object3D, Vector3 } from "three";

import { EXPLODED_WEAPON } from "./list";
import { readProgress } from "./scroll";
import { useWeapon } from "./weapon";

// One weapon in the middle. Scrolling pushes every part away from the centre and back,
// while the camera circles it.

type Part = { node: Object3D; base: Vector3; offset: Vector3 };

function smooth(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function Exploding() {
  const weapon = useWeapon(EXPLODED_WEAPON);
  const turn = useRef<Group>(null);
  const amount = useRef(0);
  const parts = useMemo<Part[]>(() => {
    weapon.updateMatrixWorld(true);
    const list: Part[] = [];
    weapon.traverse((child) => {
      if (!(child instanceof Mesh) || !child.parent) return;
      const centre = new Box3().setFromObject(child, true).getCenter(new Vector3());
      const away = centre.lengthSq() > 1e-6 ? centre.clone().normalize() : new Vector3(0, 1, 0);
      const target = centre.clone().add(away.multiplyScalar(0.7)).add(centre.clone().multiplyScalar(0.6));
      const from = child.parent.worldToLocal(centre.clone());
      const to = child.parent.worldToLocal(target);
      list.push({ node: child, base: child.position.clone(), offset: to.sub(from) });
    });
    return list;
  }, [weapon]);

  useFrame((state, delta) => {
    const p = readProgress();
    const goal = smooth(0.12, 0.42, p) * (1 - smooth(0.68, 0.95, p));
    amount.current += (goal - amount.current) * (1 - Math.exp(-delta * 6));
    for (const part of parts) part.node.position.copy(part.base).addScaledVector(part.offset, amount.current);
    const angle = 0.6 + p * Math.PI * 1.5;
    state.camera.position.set(Math.sin(angle) * 4.2, 1.6, Math.cos(angle) * 4.2);
    state.camera.lookAt(0, 0, 0);
    if (turn.current) turn.current.rotation.y += delta * 0.15;
  });

  return (
    <group ref={turn}>
      <primitive object={weapon} />
    </group>
  );
}

export default function ExplodedScene() {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [3, 1.6, 3], fov: 40 }}>
      <color attach="background" args={["#15120d"]} />
      <hemisphereLight args={["#e9e3d6", "#15120d", 1.1]} />
      <directionalLight position={[4, 6, 3]} intensity={2} />
      <directionalLight position={[-4, 2, -3]} intensity={0.8} color="#ffb000" />
      <Exploding />
      <gridHelper args={[8, 16, "#a87400", "#3a352c"]} position={[0, -1.3, 0]} />
    </Canvas>
  );
}
