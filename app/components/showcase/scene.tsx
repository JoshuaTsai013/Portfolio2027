import { Suspense, useEffect, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Bounds, Center, OrbitControls, useGLTF } from "@react-three/drei";
import { Mesh, type Material } from "three";

// Colours from the Field Manual palette (app.css): amber HUD lines on the CRT's dark screen.
const AMBER = "#ffb000";
const PAPER = "#e9e3d6";

function setWireframe(material: Material | Material[], on: boolean) {
  for (const m of Array.isArray(material) ? material : [material]) {
    if ("wireframe" in m) (m as Material & { wireframe: boolean }).wireframe = on;
  }
}

function Model({ src, wireframe }: { src: string; wireframe: boolean }) {
  const { scene } = useGLTF(src);
  const copy = useMemo(() => scene.clone(true), [scene]);
  useEffect(() => {
    copy.traverse((child) => {
      if (child instanceof Mesh) setWireframe(child.material, wireframe);
    });
  }, [copy, wireframe]);
  return <primitive object={copy} />;
}

/** Shown until a real model exists; captioned as a stand-in by the showcase. */
function StandIn({ wireframe }: { wireframe: boolean }) {
  return (
    <mesh>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial color={PAPER} flatShading wireframe={wireframe} />
    </mesh>
  );
}

export default function Scene({ src, wireframe, spin }: { src: string | null; wireframe: boolean; spin: boolean }) {
  return (
    <Canvas className="showcase-canvas" dpr={[1, 1.5]} camera={{ position: [3, 2, 4], fov: 35 }}>
      <color attach="background" args={["#15120d"]} />
      <hemisphereLight args={[PAPER, "#15120d", 1.2]} />
      <directionalLight position={[4, 6, 3]} intensity={2} />
      <directionalLight position={[-4, 2, -3]} intensity={0.8} color={AMBER} />
      {/* Suspends inside the canvas while a model loads; keyed by model so the camera refits. */}
      <Suspense fallback={null}>
        <Bounds key={src ?? "stand-in"} fit clip observe margin={1.2}>
          <Center>{src ? <Model src={src} wireframe={wireframe} /> : <StandIn wireframe={wireframe} />}</Center>
        </Bounds>
      </Suspense>
      <OrbitControls makeDefault autoRotate={spin} autoRotateSpeed={1} enablePan={false} />
    </Canvas>
  );
}
