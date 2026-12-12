import { useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Group } from "three";

import { TURNTABLE_WEAPONS } from "./list";
import { readProgress } from "./scroll";
import { useWeapon } from "./weapon";

// The model sits to one side (above the text on a phone) and turns; each scroll section
// swaps in the next weapon.

function Slot({ id, index }: { id: string; index: number }) {
  const weapon = useWeapon(id);
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    // Sections: an intro, then one per weapon, so section k (k >= 1) shows weapon k - 1.
    const section = Math.round(readProgress() * TURNTABLE_WEAPONS.length);
    const goal = index === Math.min(TURNTABLE_WEAPONS.length - 1, Math.max(0, section - 1)) ? 1 : 0;
    const k = 1 - Math.exp(-delta * 8);
    const s = g.scale.x + (goal - g.scale.x) * k;
    g.scale.setScalar(Math.max(s, 0.0001));
    g.visible = s > 0.01;
    g.rotation.y += delta * 0.5 + (1 - s) * delta * 4;
  });
  return (
    <group ref={ref} scale={index === 0 ? 1 : 0}>
      <primitive object={weapon} />
    </group>
  );
}

function Stage() {
  const wide = useThree((s) => s.size.width > s.size.height);
  return (
    <group position={wide ? [1.2, 0, 0] : [0, 0.75, 0]}>
      {TURNTABLE_WEAPONS.map((id, i) => (
        <Slot key={id} id={id} index={i} />
      ))}
      <mesh position={[0, -1.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.1, 1.18, 48]} />
        <meshBasicMaterial color="#ffb000" />
      </mesh>
    </group>
  );
}

export default function TurntableScene() {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.3, 5], fov: 40 }}>
      <color attach="background" args={["#15120d"]} />
      <hemisphereLight args={["#e9e3d6", "#15120d", 1.1]} />
      <directionalLight position={[4, 6, 3]} intensity={2} />
      <directionalLight position={[-4, 2, -3]} intensity={0.8} color="#ffb000" />
      <Stage />
    </Canvas>
  );
}
