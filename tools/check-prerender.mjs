// Fails if any prerendered page in build/client is an empty shell.
// Proof that crawlers and no-JS visitors get real text, not just <div id="root">.
// Run after `npm run build`.
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const OUT_DIR = "build/client";
const MIN_TEXT_CHARS = 10;
// React Router's SPA fallback is intentionally empty; it is not a content page.
const SKIP = new Set(["__spa-fallback.html"]);

async function findHtml(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await findHtml(path)));
    else if (entry.name.endsWith(".html") && !SKIP.has(entry.name)) files.push(path);
  }
  return files;
}

function visibleText(html) {
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? "";
  return body
    .replace(/<(script|style|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

let files;
try {
  files = await findHtml(OUT_DIR);
} catch {
  console.error(`check-prerender: ${OUT_DIR} not found. Run \`npm run build\` first.`);
  process.exit(1);
}

if (files.length === 0) {
  console.error(`check-prerender: no HTML pages in ${OUT_DIR}.`);
  process.exit(1);
}

let failed = 0;
for (const file of files) {
  const text = visibleText(await readFile(file, "utf8"));
  const name = relative(OUT_DIR, file).replaceAll("\\", "/");
  if (text.length < MIN_TEXT_CHARS) {
    console.error(`FAIL ${name}: only ${text.length} visible characters`);
    failed++;
  } else {
    console.log(`ok   ${name}: ${text.length} visible characters`);
  }
}

if (failed > 0) {
  console.error(`check-prerender: ${failed} of ${files.length} pages have no content.`);
  process.exit(1);
}
