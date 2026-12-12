import spec from "../../../tools/models/weapons.json";

// What the 3D showcase on the game page loads: the hand-modeled weapons listed in
// tools/models/weapons.json, in that order, as written by `npm run models` (public/models/
// is generated, N5). An empty list shows a plain stand-in shape, labelled as such.
//
// Only the `full` files are shown for now. The `base` files (hand-made meshes only) wait
// on the BACKLOG [ask] about how to show the kit-generated trim and fitting parts.
export const SHOWCASE_MODELS: readonly { id: string; src: string }[] = spec.weapons.map((id) => ({
  id,
  src: `/models/weapons/${id}.full.glb`,
}));
