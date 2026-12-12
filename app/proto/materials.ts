import { Color, type Material, Mesh, MeshStandardMaterial, type Object3D, Vector4 } from "three";

// The game's materials rebuilt for the web, from docs/game-materials.md: each armoured
// surface is a layered material whose wear layers (R, G, B of the `_mask` vertex
// attribute) blend over a base layer, top-down. One flat colour per layer stands in for
// the game's textures. Plain hangar materials and the boss lens get flat values.

type Layer = [colour: string, metallic: number, smoothness: number];

const BOSS_1: Layer = ["#aba9ac", 0.83, 0.47];
const BOSS_2: Layer = ["#332920", 0.06, 0.13];
const BOSS_3: Layer = ["#050302", 0, 0.03];
const HUB_GRIME: Layer = ["#211713", 0.16, 0.17];
const NONE: Layer = ["#000000", 0, 0];

// Layers 0 (base) to 3 (mask B). Two-layer hangar materials leave 2 and 3 unused (mask 0).
const LAYERED: Record<string, [Layer, Layer, Layer, Layer]> = {
  MAT_Weapon: [["#383838", 0.04, 0.28], ["#92949b", 0.94, 0.55], ["#cccdd1", 1, 0.82], ["#37383b", 0, 0.11]],
  MAT_MechBody: [["#5d6066", 0.05, 0.71], ["#abacaf", 0.91, 0.55], ["#644337", 0.37, 0.21], ["#343436", 0, 0.14]],
  MAT_BossArmor: [["#282828", 0, 0.3], ["#74583e", 0.83, 0.47], BOSS_2, BOSS_3],
  MAT_BossBarrel: [["#7e818d", 1, 0.54], BOSS_1, BOSS_2, BOSS_3],
  MAT_BossHullA: [["#453925", 0, 0.33], BOSS_1, BOSS_2, ["#0c0805", 0, 0.03]],
  MAT_BossHullB: [["#5f5f5e", 0, 0.38], BOSS_1, BOSS_2, BOSS_3],
  MAT_BossTrack: [["#7f7a73", 0.74, 0.33], BOSS_1, BOSS_2, BOSS_3],
  MAT_HubPlate: [["#53555a", 1, 0.38], HUB_GRIME, NONE, NONE],
  MAT_HubSteel: [["#6d6f73", 1, 0.5], HUB_GRIME, NONE, NONE],
};

// Linear RGBA, metallic, roughness, emission strength (0 = none).
type Plain = [r: number, g: number, b: number, a: number, metallic: number, roughness: number, emission: number];
const PLAIN: Record<string, Plain> = {
  MAT_HubRubber: [0.055, 0.055, 0.065, 1, 0, 0.92, 0],
  MAT_HubHazard: [0.95, 0.78, 0.08, 1, 0, 0.72, 0],
  MAT_HubAccent: [0.95, 0.36, 0.05, 1, 0, 0.55, 3],
  MAT_HubTarget: [0.78, 0.1, 0.1, 1, 0, 0.72, 0],
  MAT_HubGlass: [0.25, 0.55, 0.7, 0.2, 0, 0.08, 0],
  MAT_HubScreen: [0.2, 0.85, 0.95, 1, 0, 0.3, 3],
  MAT_HubHolo: [0.15, 0.8, 1, 0.28, 0, 0.2, 3],
  MAT_BossLens: [0.05, 0.05, 0.05, 1, 0, 0.05, 1],
};
// No saved settings in the game (docs/game-materials.md, open questions): flat for now.
const CONCRETE = new MeshStandardMaterial({ color: "#3d3c3a", metalness: 0, roughness: 0.84 });

const LAYER_VERTEX = /* glsl */ `
attribute vec4 _mask;
varying vec4 vMask;
`;
const LAYER_FRAGMENT = /* glsl */ `
uniform vec3 uColour0;
uniform vec3 uColour1;
uniform vec3 uColour2;
uniform vec3 uColour3;
uniform vec4 uMetallic;
uniform vec4 uSmoothness;
varying vec4 vMask;
vec4 layerWeights(vec4 mask) {
  float w3 = mask.b;
  float w2 = min(mask.g, 1.0 - w3);
  float used = clamp(w3 + mask.g, 0.0, 1.0);
  float w1 = min(mask.r, 1.0 - used);
  used = clamp(used + mask.r, 0.0, 1.0);
  return vec4(1.0 - used, w1, w2, w3);
}
`;

function layered(name: string, layers: [Layer, Layer, Layer, Layer]): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name });
  const uniforms = {
    uColour0: { value: new Color(layers[0][0]) },
    uColour1: { value: new Color(layers[1][0]) },
    uColour2: { value: new Color(layers[2][0]) },
    uColour3: { value: new Color(layers[3][0]) },
    uMetallic: { value: new Vector4(...layers.map((l) => l[1])) },
    uSmoothness: { value: new Vector4(...layers.map((l) => l[2])) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = LAYER_VERTEX + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n  vMask = _mask;",
    );
    shader.fragmentShader = LAYER_FRAGMENT + shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  vec4 lw = layerWeights(vMask);
  diffuseColor.rgb = lw.x * uColour0 + lw.y * uColour1 + lw.z * uColour2 + lw.w * uColour3;`,
      )
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n  metalnessFactor = dot(lw, uMetallic);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = 1.0 - dot(lw, uSmoothness);");
  };
  // Every layered material compiles to the same program; only the uniforms differ.
  material.customProgramCacheKey = () => "game-layered";
  return material;
}

function plain(name: string, [r, g, b, a, metallic, roughness, emission]: Plain): MeshStandardMaterial {
  const colour = new Color().setRGB(r, g, b);
  return new MeshStandardMaterial({
    name,
    color: colour,
    metalness: metallic,
    roughness,
    transparent: a < 1,
    opacity: a,
    depthWrite: a >= 1,
    emissive: emission > 0 ? colour : new Color(0, 0, 0),
    emissiveIntensity: emission,
  });
}

const cache = new Map<string, Material>();

function gameMaterial(name: string): Material | undefined {
  if (!cache.has(name)) {
    const material = LAYERED[name]
      ? layered(name, LAYERED[name])
      : PLAIN[name]
        ? plain(name, PLAIN[name])
        : name === "MAT_HubConcrete"
          ? CONCRETE
          : undefined;
    if (material) cache.set(name, material);
  }
  return cache.get(name);
}

/** Swaps every mesh's GLB material for the game's look, by material name; others stay. */
export function applyGameMaterials(root: Object3D): Object3D {
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const swap = (m: Material) => (child.geometry.attributes._mask || !LAYERED[m.name] ? gameMaterial(m.name) ?? m : m);
    child.material = Array.isArray(child.material) ? child.material.map(swap) : swap(child.material);
  });
  return root;
}
