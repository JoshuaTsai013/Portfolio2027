import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { Box3, Group, Mesh, MeshStandardMaterial, Sphere, Vector3 } from "three";

// Neutral surface: the GLBs' vertex colours are shader data, not paint (BACKLOG [ask]).
export const SURFACE = new MeshStandardMaterial({ color: "#b9b2a4", metalness: 0.2, roughness: 0.55 });

export const weaponSrc = (id: string) => `/models/weapons/${id}.full.glb`;

/** A copy of a weapon, centred on its bounding box and scaled to a bounding radius of 1. */
export function useWeapon(id: string): Group {
  const { scene } = useGLTF(weaponSrc(id));
  return useMemo(() => {
    const root = scene.clone(true);
    root.updateMatrixWorld(true);
    const box = new Box3().setFromObject(root, true);
    const radius = box.getBoundingSphere(new Sphere()).radius || 1;
    root.position.sub(box.getCenter(new Vector3()));
    root.traverse((child) => {
      if (child instanceof Mesh) child.material = SURFACE;
    });
    const holder = new Group();
    holder.add(root);
    holder.scale.setScalar(1 / radius);
    return holder;
  }, [scene]);
}
