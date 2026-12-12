import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { Box3, Group, MathUtils, Mesh, MeshStandardMaterial, PerspectiveCamera, Sphere, Vector3 } from "three";

// Colours from the Field Manual palette (app.css): amber HUD lines on the CRT's dark screen.
const AMBER = "#ffb000";
const PAPER = "#e9e3d6";
// Neutral surface for the weapons. Their vertex colours are data channels for the game's
// shaders (red marks barrels and fittings, blue holds a 0-1 gradient), not paint, so the
// viewer ignores them until the site's look for the weapons is decided (BACKLOG [ask]).
const SURFACE = "#b9b2a4";
// Direction the camera looks from, and how much room to leave around the model.
const VIEW = new Vector3(3, 2, 4).normalize();
const MARGIN = 1.15;

type Controls = { target: Vector3; minDistance: number; maxDistance: number; update(): void };

/**
 * Moves its children so their bounding box is centred on the origin, then points the camera
 * and the orbit target at that centre from a distance that fits the whole model. Weapons are
 * exported with their game pivots (often the grip or the mount), so without this they turn
 * and zoom around a point off to one side.
 */
function Framed({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null);
  const get = useThree((s) => s.get);
  // Re-run when the controls appear (they register after the first render) or the canvas resizes.
  const ready = useThree((s) => s.controls !== null);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);

  useLayoutEffect(() => {
    const g = group.current;
    if (!g || !width || !height) return;
    const camera = get().camera as PerspectiveCamera;
    const controls = get().controls as unknown as Controls | null;
    g.position.set(0, 0, 0);
    g.updateMatrixWorld(true);
    const box = new Box3().setFromObject(g, true);
    if (box.isEmpty()) return;
    g.position.copy(box.getCenter(new Vector3())).negate();
    const radius = box.getBoundingSphere(new Sphere()).radius || 1;

    // Fit the bounding sphere into the narrower of the vertical and horizontal field of view.
    const vertical = MathUtils.degToRad(camera.fov);
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * (width / height));
    const distance = (radius * MARGIN) / Math.sin(Math.min(vertical, horizontal) / 2);
    camera.position.copy(VIEW).multiplyScalar(distance);
    camera.near = distance / 100;
    camera.far = distance * 10;
    camera.updateProjectionMatrix();
    camera.lookAt(0, 0, 0);
    if (controls) {
      controls.target.set(0, 0, 0);
      controls.minDistance = radius * 1.1;
      controls.maxDistance = distance * 3;
      controls.update();
    }
  }, [get, ready, width, height]);

  return <group ref={group}>{children}</group>;
}

function Model({ src, wireframe }: { src: string; wireframe: boolean }) {
  const { scene } = useGLTF(src);
  const material = useMemo(
    () => new MeshStandardMaterial({ color: SURFACE, metalness: 0.2, roughness: 0.55, wireframe }),
    [wireframe],
  );
  const copy = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((child) => {
      if (child instanceof Mesh) child.material = material;
    });
    return root;
  }, [scene, material]);
  useEffect(() => () => material.dispose(), [material]);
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
      {/* Suspends inside the canvas while a model loads; keyed by model so it is measured again. */}
      <Suspense fallback={null}>
        <Framed key={src ?? "stand-in"}>
          {src ? <Model src={src} wireframe={wireframe} /> : <StandIn wireframe={wireframe} />}
        </Framed>
      </Suspense>
      <OrbitControls makeDefault autoRotate={spin} autoRotateSpeed={1} enablePan={false} />
    </Canvas>
  );
}
