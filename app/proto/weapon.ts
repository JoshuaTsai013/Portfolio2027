import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { Box3, Group, Sphere, Vector3 } from "three";

import { applyGameMaterials } from "./materials";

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
    applyGameMaterials(root);
    const holder = new Group();
    holder.add(root);
    holder.scale.setScalar(1 / radius);
    return holder;
  }, [scene]);
}
