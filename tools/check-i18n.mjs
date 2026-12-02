// Fails when the two languages drift apart (CLAUDE.md invariant "both languages stay paired"):
//   1. every locale file in app/i18n/locales has exactly the same keys, none empty;
//   2. every MDX file under app/content is named <name>.<lang>.mdx and exists in every language.
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const LOCALES = "app/i18n/locales";
const CONTENT = "app/content";
const problems = [];

function flatten(obj, prefix = "", out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") flatten(v, key, out);
    else out.set(key, v);
  }
  return out;
}

const localeFiles = (await readdir(LOCALES)).filter((f) => f.endsWith(".json")).sort();
const langs = localeFiles.map((f) => f.slice(0, -5));
const keys = new Map();
for (const f of localeFiles) {
  keys.set(f.slice(0, -5), flatten(JSON.parse(await readFile(join(LOCALES, f), "utf8"))));
}
const allKeys = new Set([...keys.values()].flatMap((m) => [...m.keys()]));
for (const [lang, map] of keys) {
  for (const k of allKeys) {
    if (!map.has(k)) problems.push(`${lang}.json: missing key ${k}`);
    else if (typeof map.get(k) !== "string" || map.get(k).trim() === "") problems.push(`${lang}.json: empty or non-text value at ${k}`);
  }
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (e.name.endsWith(".mdx")) out.push(relative(CONTENT, p).replaceAll("\\", "/"));
  }
  return out;
}

const pattern = new RegExp(`^(.+)\\.(${langs.map((l) => l.replace("-", "\\-")).join("|")})\\.mdx$`);
const pages = new Map();
for (const file of await walk(CONTENT)) {
  const m = pattern.exec(file);
  if (!m) { problems.push(`${CONTENT}/${file}: name must be <name>.<lang>.mdx with lang in ${langs.join(", ")}`); continue; }
  if (!pages.has(m[1])) pages.set(m[1], new Set());
  pages.get(m[1]).add(m[2]);
}
for (const [name, have] of pages) {
  for (const lang of langs) if (!have.has(lang)) problems.push(`${CONTENT}/${name}.${lang}.mdx is missing`);
}

if (problems.length) {
  for (const p of problems) console.error("FAIL " + p);
  console.error(`check-i18n: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`check-i18n: ${langs.length} languages, ${allKeys.size} keys, ${pages.size} content pages, all paired`);
