# Game materials: how to rebuild them in three.js

How the game colours its mechs, weapons, bosses and hangar, written so the site can
rebuild the look in a three.js shader from the GLBs in `public/models/`. Read from the
game project on 2026-12-13: its Unity material files, the Blender kit scripts that paint
the masks (`mech_kit.py`, `weapon_kit.py`, `boss_kit.py`, `hub_kit.py`), and the HDRP
17.3 Layered Lit shader source. Re-read those if the game's look changes; numbers here
are a snapshot.

## The idea in one paragraph

Every armoured surface in the game uses one **HDRP Layered Lit** material: up to four
layers (a base surface plus wear layers such as bare steel, rust, soot), each with its
own colour, metallic and smoothness. Which layer shows where is decided by a **vertex
mask** the Blender kits paint: red, green and blue each switch on one wear layer.
The textures add fine detail inside a layer; the mask decides the layout. So a shader
that knows each layer's flat colour and reads the mask already looks like the game
at a distance. The GLBs carry the mask; this page gives the layer values and the blend.

## The mask in the GLB files

- Attribute **`_MASK`** (vec4, normalized unsigned byte). In three.js:
  `geometry.attributes._mask`. Every mesh in every file has it; on the few meshes the
  kits never painted (the hangar's holo panels) it is plain white, and their material
  ignores it.
- It is **not** `COLOR_0` on purpose: any glTF viewer, three.js included, multiplies
  `COLOR_0` into the colour, which turns unmasked areas black. The mask is data.
- The numbers are **exactly what the game's shader reads**, in 0–1:
  - mech, weapon and boss kits paint a linear FLOAT_COLOR mask and export it linear;
  - the hub kit paints a BYTE_COLOR (sRGB) mask and Unity reads the stored byte, so the
    export copies the stored byte, not Blender's linear decode (0.53 average, not 0.33).
  Do not convert it from sRGB in the shader.
- Alpha is always 1.
- `npm run models` writes it (`tools/models/build-models.mjs` renames `COLOR_0` to
  `_MASK`; `export_kit.py` `mask_as_read()` handles the colour spaces).

## What each channel means

| GLB material (`material.name`) | R | G | B |
|---|---|---|---|
| `MAT_Weapon` (the 7 weapons) | bare gunmetal, set per part from its name, so 0 or 1 | polished wear on convex edges | grime in recesses |
| `MAT_MechBody` (current mech, Boxy) | bare oily steel: recesses, moving joints | rust: low on the legs and on up-facing surfaces | thruster soot around the nozzles and foot-dust points |
| `MAT_Boss*` (BossHT and its weapons) | chipped paint showing steel and red primer: large worn patches, front and bottom | rust, mud, oil: from the ground up and on up-facing surfaces | soot around every muzzle and soot point |
| `MAT_HubPlate`, `MAT_HubSteel` (hangar) | grime | always 0 | always 0 |

Other hangar materials (`MAT_HubConcrete`, `MAT_HubRubber`, `MAT_HubHazard`,
`MAT_HubAccent`, `MAT_HubTarget`, `MAT_HubGlass`, `MAT_HubScreen`, `MAT_HubHolo`) and
`MAT_BossLens` do not use the mask: see "Plain materials" below.

## How the layers blend (HDRP Layered Lit)

All layered materials here set **Vertex Color Mode = Multiply** and have no layer mask
texture, so the blend mask is just the vertex mask. Weights go **top-down**: layer 3
takes what its channel asks for, layer 2 takes what it asks for out of what is left,
and so on; the base layer gets the remainder.

```
m3 = mask.b, m2 = mask.g, m1 = mask.r, m0 = mask.a (= 1)
used = 0
for layer i from 3 down to 0:
    w[i] = min(m[i], 1 - used)
    used = clamp(used + m[i], 0, 1)
value = w0*layer0 + w1*layer1 + w2*layer2 + w3*layer3
```

`value` is computed this way for base colour, metallic and smoothness alike. A
two-layer material (the hangar's) is the same loop with only layers 1 and 0. In GLSL:

```glsl
// mask = the _mask attribute passed through as a varying
vec4 layerWeights(vec4 mask) {         // returns (w0, w1, w2, w3)
  float w3 = mask.b;
  float w2 = min(mask.g, 1.0 - w3);
  float used = clamp(w3 + mask.g, 0.0, 1.0);
  float w1 = min(mask.r, 1.0 - used);
  used = clamp(used + mask.r, 0.0, 1.0);
  float w0 = 1.0 - used;               // mask.a is 1
  return vec4(w0, w1, w2, w3);
}
```

Smoothness to three.js: `roughness = 1 - smoothness`. Base colours below are sRGB hex
(set them on a `THREE.Color` as usual); the blend itself happens in linear space.

**Bosses add a height-based blend** (`_UseHeightBasedBlend` on, transition 0.004,
height amplitude 0.02 per layer): each layer's height map nudges where one layer gives
way to the next, which turns the soft mask edges into ragged chip lines. That needs
the height textures and UVs, which the GLBs do not carry. Without it the boss blends
with soft edges; a noise term in the shader could fake the raggedness.

## Layer values

"Colour" is the layer's base colour tint times the **average** of its base-colour
texture, so one flat colour per layer stands in for the texture. Metallic and
smoothness are the material's own numbers (these materials have no mask maps, except
the hangar's two, where the values are mask-map averages).

### `MAT_Weapon`

| Layer | Mask | Colour | Metallic | Smoothness | Made of |
|---|---|---|---|---|---|
| 0 | base | `#383838` | 0.04 | 0.28 | T_WpnFinish × 0.329 |
| 1 | R | `#92949b` | 0.94 | 0.55 | T_WpnSteel |
| 2 | G | `#cccdd1` | 1.00 | 0.82 | T_WpnPolish |
| 3 | B | `#37383b` | 0.00 | 0.11 | T_WpnSteel × 0.4 |

### `MAT_MechBody` (current mech and Boxy)

| Layer | Mask | Colour | Metallic | Smoothness | Made of |
|---|---|---|---|---|---|
| 0 | base (paint) | `#5d6066` | 0.05 | 0.71 | T_MechPaint × (0.518, 0.537, 0.569) |
| 1 | R | `#abacaf` | 0.91 | 0.55 | T_MechSteel |
| 2 | G | `#644337` | 0.37 | 0.21 | T_MechRust |
| 3 | B | `#343436` | 0.00 | 0.14 | T_MechSteel × 0.322 |

Layer 0's tint is the mech's paint colour: the one colour the game lets you change.

### Boss (`MAT_BossArmor`, `MAT_BossBarrel`, `MAT_BossHullA`, `MAT_BossHullB`, `MAT_BossTrack`)

Layers 1–3 are shared; layer 0 is the family.

| Material | Layer 0 colour | Metallic | Smoothness | Made of |
|---|---|---|---|---|
| `MAT_BossArmor` | `#282828` | 0.00 | 0.30 | T_BossArmor × 0.22 |
| `MAT_BossBarrel` | `#7e818d` | 1.00 | 0.54 | T_BossBarrel × (0.85, 0.86, 0.90) |
| `MAT_BossHullA` | `#453925` | 0.00 | 0.33 | T_BossHullA × (0.352, 0.295, 0.203) |
| `MAT_BossHullB` | `#5f5f5e` | 0.00 | 0.38 | T_BossHullB × 0.497 |
| `MAT_BossTrack` | `#7f7a73` | 0.74 | 0.33 | T_BossTrack |

| Layer | Mask | Colour | Metallic | Smoothness | Made of |
|---|---|---|---|---|---|
| 1 | R | `#aba9ac` (Armor: `#74583e`) | 0.83 | 0.47 | T_BossChip (Armor tinted 0.686, 0.532, 0.377) |
| 2 | G | `#332920` | 0.06 | 0.13 | T_BossGrime |
| 3 | B | `#050302` (HullA: `#0c0805`) | 0.00 | 0.03 | T_BossGrime × 0.23 (HullA × 0.371) |

### Hangar (`MAT_HubPlate`, `MAT_HubSteel`): two layers

| Material | Layer 0 colour | Metallic | Smoothness | Layer 1 (R, grime) |
|---|---|---|---|---|
| `MAT_HubPlate` | `#53555a` | 1.00 | 0.38 | `#211713`, metallic 0.16, smoothness 0.17 |
| `MAT_HubSteel` | `#6d6f73` | 1.00 | 0.50 | same |

## Plain materials (no mask)

| GLB material | Colour (RGBA) | Metallic | Roughness | Emission |
|---|---|---|---|---|
| `MAT_HubRubber` | 0.055, 0.055, 0.065, 1 | 0 | 0.92 | – |
| `MAT_HubHazard` | 0.95, 0.78, 0.08, 1 | 0 | 0.72 | – |
| `MAT_HubAccent` | 0.95, 0.36, 0.05, 1 | 0 | 0.55 | strength 3 |
| `MAT_HubTarget` | 0.78, 0.10, 0.10, 1 | 0 | 0.72 | – |
| `MAT_HubGlass` | 0.25, 0.55, 0.70, 0.20 | 0 | 0.08 | – |
| `MAT_HubScreen` | 0.20, 0.85, 0.95, 1 | 0 | 0.30 | strength 3 |
| `MAT_HubHolo` | 0.15, 0.80, 1.00, 0.28 | 0 | 0.20 | strength 3 |
| `MAT_BossLens` | 0.05, 0.05, 0.05, 1 | 0 | 0.05 | red, LDR (0.94, 0.06, 0.10) |

The hangar rows are the hub kit's Blender values (`HUB_MAT_LOOK`), which go to Unity
with the FBX; no separate Unity material file for them was found. Values are linear,
as Blender stores them.

## Open questions

- **`MAT_HubConcrete`**: its Unity material file saves no settings, only layer-0
  textures (average colour `#3d3c3a`, smoothness about 0.16). With the shader's
  defaults the vertex mask is off. Either the concrete has no grime in the game, or the
  file on disk is not what the editor shows. Until that is checked, render it flat.
- The game draws everything through a full-screen watercolour-and-ink pass (its
  "canvas look"), which flattens texture detail; that is separate from these materials.
