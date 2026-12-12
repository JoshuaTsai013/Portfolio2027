// `npm run models`: source .blend -> raw GLB (Blender, headless) -> web GLB in public/models/.
// `npm run models -- mech boss` runs only those jobs ("weapons" plus the job ids in assets.json).
//
// public/models/ is generated (N5): never edit it by hand, rerun this.
// Machine-local paths (Blender, the source .blend files, the assets folder) come from
// tools/local.config.json, which is gitignored:
//   { "assets": "...", "blender": ".../blender.exe", "weaponsBlend": ".../weapons.blend",
//     "hubBlend", "bossBlend", "boxyLegsBlend", "boxyTrackABlend", "boxyTrackBBlend": "..." }
// Raw exports go to <assets>/export/<job>/ (outside the repo); only the optimised files land here.
//
// Jobs:
//   weapons  the seven hand-modelled weapons (weapons.json, export_weapons.py), full + base each
//   hangar, mech, boxy_*, boss  kit-built models (assets.json, export_kit.py)
//
// Optimisation: dedup, prune, weld, then Meshopt compression (EXT_meshopt_compression, with
// quantisation). No textures. The game's vertex mask ships as _MASK (see optimise()).
// Fails if a file breaks its budget, or the weapons break their total.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const HERE = "tools/models";
const OUT = "public/models";

const config = JSON.parse(readFileSync("tools/local.config.json", "utf8"));
const weaponSpec = JSON.parse(readFileSync(join(HERE, "weapons.json"), "utf8"));
const assetSpec = JSON.parse(readFileSync(join(HERE, "assets.json"), "utf8"));

const allJobs = ["weapons", ...Object.keys(assetSpec.jobs)];
const asked = process.argv.slice(2);
for (const a of asked) if (!allJobs.includes(a)) throw new Error(`unknown job ${a}; jobs: ${allJobs.join(", ")}`);
const jobs = asked.length ? asked : allJobs;

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });

// Triangles drawn, not stored: dedup() lets several nodes share one mesh, and each one draws it.
function triangles(doc) {
  let n = 0;
  for (const node of doc.getRoot().listNodes())
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      const idx = prim.getIndices();
      n += (idx ? idx.getCount() : prim.getAttribute("POSITION").getCount()) / 3;
    }
  return n;
}

function blender(blend, script, args) {
  const log = execFileSync(config.blender, ["-b", "--factory-startup", blend, "--python", join(HERE, script), "--", ...args], {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  const line = log.split(/\r?\n/).find((l) => l.startsWith("EXPORT_REPORT"));
  if (!line) {
    console.error(log);
    throw new Error(`Blender (${script} ${args[1] ?? ""}) did not report back`);
  }
  return JSON.parse(line.slice(13));
}

const problems = [];
const rows = [];

// Optimise one raw GLB into public/models/<rel>. setExtras(root, node) may add extras back.
async function optimise(rawFile, rel, budget, setExtras) {
  const doc = await io.read(rawFile);
  // The vertex colours are the game's layer mask (docs/game-materials.md), not paint. Shipped as
  // COLOR_0, every glTF viewer (three.js included) would multiply them into the colour, so they
  // go out as the custom attribute _MASK (three.js: geometry.attributes._mask).
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives()) {
      const color = prim.getAttribute("COLOR_0");
      if (color) prim.setAttribute("_MASK", color).setAttribute("COLOR_0", null);
    }
  // quantizeGeneric 8: _MASK is a 0-1 mask, 8 bits like the colour channel it was (default 12).
  await doc.transform(
    dedup(),
    prune({ keepLeaves: true }),
    weld(),
    meshopt({ encoder: MeshoptEncoder, level: "medium", quantizeGeneric: 8 }),
  );
  const root = doc.getRoot();
  root.getAsset().generator = "portfolio2027 tools/models";
  // Nothing from the .blend's custom properties may ship (they hold local paths).
  for (const prop of [root, ...root.listScenes(), ...root.listNodes(), ...root.listMeshes(), ...root.listMaterials()])
    prop.setExtras({});
  if (setExtras) for (const node of root.listNodes()) setExtras(root, node);
  const out = join(OUT, rel);
  mkdirSync(dirname(out), { recursive: true });
  await io.write(out, doc);
  const kb = statSync(out).size / 1024;
  const tris = triangles(doc);
  rows.push({ file: rel, kb: kb.toFixed(1), triangles: tris, nodes: root.listNodes().length, rawKB: (statSync(rawFile).size / 1024).toFixed(1) });
  if (kb > budget.fileKB) problems.push(`${rel}: ${kb.toFixed(1)} KB > ${budget.fileKB} KB`);
  if (tris > budget.triangles) problems.push(`${rel}: ${tris} triangles > ${budget.triangles}`);
  if (/[a-z]:[\\/]+users[\\/]/i.test(readFileSync(out).toString("latin1"))) problems.push(`${rel}: contains an absolute local path`);
  return kb;
}

const reports = {};

if (jobs.includes("weapons")) {
  const raw = join(config.assets, "export", "weapons");
  mkdirSync(raw, { recursive: true });
  console.log("Blender: exporting", weaponSpec.weapons.length, "weapons");
  reports.weapons = blender(config.weaponsBlend, "export_weapons.py", [join(HERE, "weapons.json"), raw]);
  let total = 0;
  for (const id of weaponSpec.weapons)
    for (const variant of ["full", "base"]) {
      const name = `${id}.${variant}.glb`;
      // The only extra on a weapon: the flag that tells the viewer a part was added by a
      // generator, not by hand.
      total += await optimise(join(raw, name), `weapons/${name}`, weaponSpec.budget, (_, node) => {
        if (weaponSpec.generated_suffixes.includes(node.getName().split("_").pop().replace(/\d+$/, "")))
          node.setExtras({ generated: true });
      });
    }
  if (total > weaponSpec.budget.totalKB) problems.push(`weapons total ${total.toFixed(1)} KB > ${weaponSpec.budget.totalKB} KB`);
}

for (const id of jobs.filter((j) => j !== "weapons")) {
  const job = assetSpec.jobs[id];
  const raw = join(config.assets, "export", id);
  mkdirSync(raw, { recursive: true });
  console.log("Blender: exporting", id);
  const report = blender(config[job.blend], "export_kit.py", [join(HERE, "assets.json"), id, raw]);
  reports[id] = report;
  for (const entry of report) {
    const isWeapon = job.weapon_dir && entry.file.startsWith(job.weapon_dir + "/");
    // A boss weapon package's root carries the mount slot(s) it fits, so the site can put it
    // on hp_<slot> without a separate table. Other files get the job's "marks" (by node name):
    // which chassis a file is, and what each swap point takes.
    const extras = isWeapon
      ? (_, node) => {
          if (node.getName() === entry.root) node.setExtras({ slots: entry.slots });
        }
      : job.marks
        ? (_, node) => {
            if (job.marks[node.getName()]) node.setExtras(job.marks[node.getName()]);
          }
        : undefined;
    await optimise(join(raw, entry.file), `${job.dir}/${entry.file}`, isWeapon ? job.weapon_budget : job.budget, extras);
  }
}

console.table(rows);
writeFileSync(join(config.assets, "export", "report.json"), JSON.stringify({ blender: reports, rows }, null, 2));
if (problems.length) {
  console.error("Over budget:\n  " + problems.join("\n  "));
  process.exit(1);
}
