import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Group, Vector3 } from "three";

import { HANGAR_WEAPONS } from "./list";
import { readProgress, settle } from "./scroll";
import { useWeapon } from "./weapon";

// A corridor of plain boxes standing in for the hangar. The camera walks down it and stops
// at each station; the weapon there turns on its pedestal.
const SPACING = 9;
const LENGTH = (HANGAR_WEAPONS.length + 2) * SPACING;

// Camera stops: the entrance, one per weapon, then a look back from the far end.
type Stop = { cam: Vector3; look: Vector3 };
const STOPS: Stop[] = [
  { cam: new Vector3(0, 2.4, 7), look: new Vector3(0, 1.4, -SPACING) },
  ...HANGAR_WEAPONS.map((_, i) => {
    const z = -(i + 1) * SPACING;
    const side = i % 2 === 0 ? 1 : -1;
    return { cam: new Vector3(side * -0.6, 1.7, z + 3.6), look: new Vector3(side * 2.2, 1.3, z) };
  }),
  { cam: new Vector3(0, 3.2, -LENGTH + 4), look: new Vector3(0, 1.2, 0) },
];

function Station({ id, index }: { id: string; index: number }) {
  const weapon = useWeapon(id);
  const spin = useRef<Group>(null);
  const side = index % 2 === 0 ? 1 : -1;
  const z = -(index + 1) * SPACING;
  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * 0.4;
  });
  return (
    <group position={[side * 2.2, 0, z]}>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.9, 1, 0.8, 24]} />
        <meshStandardMaterial color="#3a352c" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.81, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.75, 0.85, 32]} />
        <meshBasicMaterial color="#ffb000" />
      </mesh>
      <group ref={spin} position={[0, 1.5, 0]} scale={0.75}>
        <primitive object={weapon} />
      </group>
      <pointLight position={[0, 3, 1.5]} intensity={12} distance={7} color="#ffcf70" />
    </group>
  );
}

function Corridor() {
  const ribs = Array.from({ length: Math.ceil(LENGTH / 4) }, (_, i) => -i * 4 + 4);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -LENGTH / 2 + 4]}>
        <planeGeometry args={[12, LENGTH + 8]} />
        <meshStandardMaterial color="#24201a" roughness={0.9} />
      </mesh>
      {ribs.map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[-5, 3, 0]}>
            <boxGeometry args={[0.5, 6, 0.5]} />
            <meshStandardMaterial color="#2e2a22" />
          </mesh>
          <mesh position={[5, 3, 0]}>
            <boxGeometry args={[0.5, 6, 0.5]} />
            <meshStandardMaterial color="#2e2a22" />
          </mesh>
          <mesh position={[0, 6, 0]}>
            <boxGeometry args={[10.5, 0.4, 0.5]} />
            <meshStandardMaterial color="#2e2a22" />
          </mesh>
        </group>
      ))}
      {[-4.6, 4.6].map((x) => (
        <mesh key={x} position={[x, 0.03, -LENGTH / 2 + 4]}>
          <boxGeometry args={[0.08, 0.04, LENGTH + 8]} />
          <meshBasicMaterial color="#a87400" />
        </mesh>
      ))}
    </group>
  );
}

const pos = new Vector3();
const look = new Vector3();
const lookNow = new Vector3(0, 1.4, -SPACING);

function Rig() {
  useFrame((state, delta) => {
    const s = readProgress() * (STOPS.length - 1);
    const i = Math.min(STOPS.length - 2, Math.floor(s));
    const t = settle(s - i);
    pos.lerpVectors(STOPS[i].cam, STOPS[i + 1].cam, t);
    look.lerpVectors(STOPS[i].look, STOPS[i + 1].look, t);
    const k = 1 - Math.exp(-delta * 6);
    state.camera.position.lerp(pos, k);
    lookNow.lerp(look, k);
    state.camera.lookAt(lookNow);
  });
  return null;
}

export default function HangarScene() {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: STOPS[0].cam.toArray(), fov: 50 }}>
      <color attach="background" args={["#15120d"]} />
      <fog attach="fog" args={["#15120d", 6, 30]} />
      <hemisphereLight args={["#e9e3d6", "#15120d", 0.6]} />
      <directionalLight position={[3, 8, 4]} intensity={0.6} />
      <Corridor />
      {HANGAR_WEAPONS.map((id, i) => (
        <Station key={id} id={id} index={i} />
      ))}
      <Rig />
    </Canvas>
  );
}
