// Fails if any prerendered page in build/client is an empty shell, or a language page
// lost its language: proof that crawlers and no-JS visitors get real text in the right
// language, not just <div id="root">. Run after `npm run build`.
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const OUT_DIR = "build/client";
const MIN_TEXT_CHARS = 10;
// React Router's SPA fallback (and 404.html, a copy of it) is intentionally empty.
const SKIP = new Set(["__spa-fallback.html", "404.html"]);
// Folder -> expected <html lang>. Keep in step with HTML_LANG in app/site.ts.
const HTML_LANG = { "zh-tw": "zh-Hant-TW", en: "en" };
const LANG_COUNT = Object.keys(HTML_LANG).length;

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
  const html = await readFile(file, "utf8");
  const text = visibleText(html);
  const name = relative(OUT_DIR, file).replaceAll("\\", "/");
  const errors = [];
  if (text.length < MIN_TEXT_CHARS) errors.push(`only ${text.length} visible characters`);
  const expected = HTML_LANG[name.split("/")[0]];
  if (expected) {
    const lang = html.match(/<html[^>]*\slang="([^"]*)"/i)?.[1];
    if (lang !== expected) errors.push(`<html lang="${lang}">, expected "${expected}"`);
    const alternates = (html.match(/<link[^>]*rel="alternate"[^>]*hreflang=/gi) || []).length;
    if (alternates < LANG_COUNT + 1) errors.push(`${alternates} hreflang links, expected ${LANG_COUNT + 1} (each language + x-default)`);
  }
  if (errors.length) {
    console.error(`FAIL ${name}: ${errors.join("; ")}`);
    failed++;
  } else {
    console.log(`ok   ${name}: ${text.length} visible characters${expected ? ", lang " + expected : ""}`);
  }
}

if (failed > 0) {
  console.error(`check-prerender: ${failed} of ${files.length} pages failed.`);
  process.exit(1);
}
