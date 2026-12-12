// `npm run models`: source .blend -> raw GLB (Blender, headless) -> web GLB in public/models/.
//
// public/models/ is generated (N5): never edit it by hand, rerun this.
// Machine-local paths (Blender, the source .blend, the assets folder) come from
// tools/local.config.json, which is gitignored:
//   { "assets": "...", "blender": ".../blender.exe", "weaponsBlend": ".../weapons.blend" }
// Raw exports go to <assets>/export/weapons/ (outside the repo); only the optimised files land here.
//
// Optimisation: dedup, prune, weld, then Meshopt compression (EXT_meshopt_compression, with
// quantisation). No textures: the weapons are coloured by vertex colour.
// Fails if a file or the total breaks the budget in weapons.json.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const HERE = "tools/models";
const OUT = "public/models/weapons";

const config = JSON.parse(readFileSync("tools/local.config.json", "utf8"));
const spec = JSON.parse(readFileSync(join(HERE, "weapons.json"), "utf8"));
const raw = join(config.assets, "export", "weapons");
mkdirSync(raw, { recursive: true });
mkdirSync(OUT, { recursive: true });

console.log("Blender: exporting", spec.weapons.length, "weapons");
const log = execFileSync(
  config.blender,
  ["-b", "--factory-startup", config.weaponsBlend, "--python", join(HERE, "export_weapons.py"), "--", join(HERE, "weapons.json"), raw],
  { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
);
const line = log.split(/\r?\n/).find((l) => l.startsWith("EXPORT_REPORT"));
if (!line) {
  console.error(log);
  throw new Error("Blender export did not report back");
}

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });

function triangles(doc) {
  let n = 0;
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      n += (idx ? idx.getCount() : prim.getAttribute("POSITION").getCount()) / 3;
    }
  return n;
}

const problems = [];
const rows = [];
let total = 0;
for (const id of spec.weapons) {
  for (const variant of ["full", "base"]) {
    const name = `${id}.${variant}.glb`;
    const doc = await io.read(join(raw, name));
    await doc.transform(dedup(), prune({ keepLeaves: true }), weld(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
    const root = doc.getRoot();
    root.getAsset().generator = "portfolio2027 tools/models";
    // Nothing from the .blend's custom properties may ship (they hold local paths); the only
    // extra is the flag that tells the viewer a part was added by a generator, not by hand.
    for (const prop of [root, ...root.listScenes(), ...root.listNodes(), ...root.listMeshes(), ...root.listMaterials()])
      prop.setExtras({});
    for (const node of root.listNodes())
      if (spec.generated_suffixes.includes(node.getName().split("_").pop().replace(/\d+$/, "")))
        node.setExtras({ generated: true });
    const out = join(OUT, name);
    await io.write(out, doc);
    const kb = statSync(out).size / 1024;
    const tris = triangles(doc);
    total += kb;
    rows.push({ file: name, kb: kb.toFixed(1), triangles: tris, rawKB: (statSync(join(raw, name)).size / 1024).toFixed(1) });
    if (kb > spec.budget.fileKB) problems.push(`${name}: ${kb.toFixed(1)} KB > ${spec.budget.fileKB} KB`);
    if (tris > spec.budget.triangles) problems.push(`${name}: ${tris} triangles > ${spec.budget.triangles}`);
  }
}
for (const r of rows) {
  const text = readFileSync(join(OUT, r.file)).toString("latin1");
  if (/[a-z]:[\\/]+users[\\/]/i.test(text)) problems.push(`${r.file}: contains an absolute local path`);
}
if (total > spec.budget.totalKB) problems.push(`total ${total.toFixed(1)} KB > ${spec.budget.totalKB} KB`);

console.table(rows);
console.log(`total ${total.toFixed(1)} KB`);
writeFileSync(join(raw, "report.json"), JSON.stringify({ blender: JSON.parse(line.slice(13)), rows }, null, 2));
if (problems.length) {
  console.error("Over budget:\n  " + problems.join("\n  "));
  process.exit(1);
}
