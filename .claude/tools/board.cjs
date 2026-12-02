#!/usr/bin/env node
// board.js -- a local kanban view of BACKLOG.md, editable, plus the git record around it.
// Zero dependencies.
//
//   npm run board                              serve on http://127.0.0.1:4747
//   node .claude/tools/board.cjs --port 5000   another port
//   node .claude/tools/board.cjs --readonly    view only: every write is refused
//   node .claude/tools/board.cjs --json        print the parsed state once and exit (no server)
//   node .claude/tools/board.cjs --file <copy> work on another file (testing against a copy);
//                                              BOARD_BACKLOG=<file> does the same
//
// Ported from the author's game project; the BACKLOG.md format is the same in both.
//
// WHY. BACKLOG.md is the one progress list (see CLAUDE.md's routing table). A board that kept
// its own copy of the items would drift from it, so this page owns no data: every `##` section of BACKLOG.md is a column, every
// `- ` line a card, every `###` a group inside a column. The page re-reads the file every few
// seconds, so an edit from VS Code or from Claude shows up without a reload.
// The "record" half comes straight from git: release tags, the commits since the last tag,
// what is not pushed yet, and BACKLOG.md's own history (what moved to Done and when).
//
// EDITING. Every write is a small operation on the card's own lines (add, edit, move, done,
// delete); every other line of the file stays byte for byte. A card is addressed by its line
// number AND its exact text: the server re-reads the file before each write, and if those
// lines no longer hold that text (VS Code or Claude changed the file in between) it looks the
// text up elsewhere, and refuses with 409 when it is gone or ambiguous. So the board never
// writes over somebody else's change; the page reloads and the user tries again. Each write
// can be undone (POST /api/undo) as long as the file was not changed after it. Line endings
// (LF or CRLF) are kept as found. Writes are accepted only from this page itself (the Host and
// Origin checks below), so another website open in the same browser cannot post here.
//
// Card references are clickable when they follow the backlog's own conventions:
//   `mem: <name>`                 -> the memory note <name>.md (Claude's memory folder)
//   `handoff <name> §n`           -> .claude/handoff/<name>.md (local only, never in git)
//   `abc1234` in backticks        -> git show --stat for that commit
// Only those two folders and real commit hashes are served, and only on 127.0.0.1.

"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { execFileSync } = require("child_process");

const PROJECT = path.resolve(__dirname, "..", "..");
const fileArg = process.argv.indexOf("--file");
const BACKLOG = fileArg >= 0 ? path.resolve(process.argv[fileArg + 1])
    : process.env.BOARD_BACKLOG ? path.resolve(process.env.BOARD_BACKLOG) : path.join(PROJECT, "BACKLOG.md");
const PAGE = path.join(__dirname, "board", "page.html");
const HANDOFF = path.join(PROJECT, ".claude", "handoff");
// The Systems and Milestones tabs read these (optional: empty tabs when missing); like BACKLOG.md they are the data, the board keeps none.
const SYSTEMS = path.join(PROJECT, "docs", "systems");
const MILESTONES = path.join(PROJECT, "docs", "MILESTONES.md");
// Claude Code keeps a project's memory under ~/.claude/projects/<path with : \ / turned into ->.
const MEMORY = process.env.BOARD_MEMORY ||
    path.join(os.homedir(), ".claude", "projects", PROJECT.replace(/[:\\/]/g, "-"), "memory");

const args = process.argv.slice(2);
const portArg = args.indexOf("--port");
const PORT = portArg >= 0 ? Number(args[portArg + 1]) : 4747;
const READONLY = args.includes("--readonly");
const DONE_COLUMN = /^Done/;
const INBOX_COLUMN = /^Inbox/;

// ---- BACKLOG.md -> columns, with the line numbers every write needs ---------------------------

const TAG_RE = /^\[([^\]\s]{1,4})\]/;

function parseItem(raw) {
    let text = raw;
    const tags = [];
    let m;
    while ((m = TAG_RE.exec(text))) {
        tags.push(m[1]);
        text = text.slice(m[0].length);
    }
    text = text.trim();
    // " — mem: x" / " — handoff x §n" trails the card; keep the text, lift the references out.
    const refs = [];
    const dash = text.lastIndexOf(" — ");
    if (dash >= 0) {
        const found = parseRefs(text.slice(dash + 3));
        if (found.length) {
            refs.push(...found);
            text = text.slice(0, dash).trim();
        }
    }
    return { text, tags, refs };
}

function parseRefs(s) {
    const refs = [];
    const re = /(mem|handoff):?\s+([a-z0-9][a-z0-9-]*)(\s*§[\d–-]+)?/g;
    let m;
    while ((m = re.exec(s))) refs.push({ kind: m[1], name: m[2], label: (m[2] + (m[3] || "")).trim() });
    return refs;
}

const ITEM_RE = /^-(?:\s+(.*)|\s*)$/;
const HEADING_RE = /^#{1,3} /;

// `lines` has no \r. Items carry start/end (0-based, inclusive) and `raw`, their exact lines.
function parseBacklog(lines) {
    const out = { title: "", intro: [], columns: [] };
    let col = null;
    let group = null;
    let item = null;
    lines.forEach((line, n) => {
        if (/^# /.test(line)) { out.title = line.slice(2).trim(); return; }
        if (/^## /.test(line)) {
            col = { name: line.slice(3).trim(), line: n, note: [], groups: [] };
            group = { name: "", line: n, items: [], placeholder: null };
            col.groups.push(group);
            out.columns.push(col);
            item = null;
            return;
        }
        if (/^### /.test(line) && col) {
            group = { name: line.slice(4).trim(), line: n, items: [], placeholder: null };
            col.groups.push(group);
            item = null;
            return;
        }
        if (!col) {
            if (line.trim() && line.trim() !== "---") out.intro.push(line.trim());
            return;
        }
        const li = ITEM_RE.exec(line);
        if (li) {
            const body = (li[1] || "").trim();
            if (body) {
                item = parseItem(body);
                item.start = item.end = n;
                group.items.push(item);
            } else {
                // A bare "-" is the empty slot left for typing in VS Code; an add fills it.
                if (group.placeholder === null) group.placeholder = n;
                item = null;
            }
            return;
        }
        if (/^\s+\S/.test(line) && item) { item.text += " " + line.trim(); item.end = n; return; }
        if (line.trim() && line.trim() !== "---") { col.note.push(line.trim()); item = null; }
    });
    for (const c of out.columns) {
        const named = c.groups.some((g) => g.name);
        // Keep the unnamed group when it is the column's only one, so an empty column can take a drop.
        c.groups = c.groups.filter((g) => g.name || g.items.length || !named);
        c.count = c.groups.reduce((n, g) => n + g.items.length, 0);
        for (const g of c.groups) for (const it of g.items) it.raw = lines.slice(it.start, it.end + 1).join("\n");
    }
    return out;
}

// ---- file I/O ---------------------------------------------------------------------------------

function readBacklog() {
    const buf = fs.readFileSync(BACKLOG, "utf8");
    return { eol: buf.includes("\r\n") ? "\r\n" : "\n", lines: buf.replace(/\r/g, "").split("\n") };
}

function writeBacklog(text) {
    const tmp = BACKLOG + ".board-tmp";
    fs.writeFileSync(tmp, text, "utf8");
    fs.renameSync(tmp, BACKLOG); // replaces in one step, so a reader never sees half a file
}

// ---- write operations -------------------------------------------------------------------------

class OpError extends Error {
    constructor(status, message) { super(message); this.status = status; }
}

const STALE = "BACKLOG.md was just changed elsewhere and this card's original text is gone. Reloaded; please try again.";

// Find the lines of `raw` at their old place, else anywhere (only when there is exactly one).
function locate(lines, start, raw) {
    const n = raw.split("\n").length;
    const at = (i) => lines.slice(i, i + n).join("\n") === raw;
    if (Number.isInteger(start) && start >= 0 && at(start)) return { start, end: start + n - 1 };
    const hits = [];
    for (let i = 0; i < lines.length; i++) if (at(i)) hits.push(i);
    return hits.length === 1 ? { start: hits[0], end: hits[0] + n - 1 } : null;
}

function findGroup(board, colName, groupName) {
    const col = board.columns.find((c) => c.name === colName);
    const group = col && col.groups.find((g) => g.name === (groupName || ""));
    if (!group) throw new OpError(409, `Section "${colName}${groupName ? " / " + groupName : ""}" not found; it may have been renamed. Reloaded.`);
    return group;
}

function groupOfLine(board, n) {
    for (const c of board.columns) for (const g of c.groups)
        if (g.items.some((it) => it.start === n)) return { col: c, group: g };
    return null;
}

// Remove lines s..e; if that leaves two blank lines touching, drop one.
function removeRange(lines, s, e) {
    lines.splice(s, e - s + 1);
    if (s > 0 && s < lines.length && lines[s - 1].trim() === "" && lines[s].trim() === "") lines.splice(s, 1);
}

// Insert `add` (lines) into a group: before `anchor` (a located item), else after its last
// item, else into its bare "-" slot, else after its heading/notes with blank lines around it.
function insertInGroup(lines, group, add, anchor) {
    if (anchor) { lines.splice(anchor.start, 0, ...add); return; }
    if (group.items.length) { lines.splice(group.items[group.items.length - 1].end + 1, 0, ...add); return; }
    if (group.placeholder !== null) { lines.splice(group.placeholder, 1, ...add); return; }
    let pos = group.line + 1;
    while (pos < lines.length && !HEADING_RE.test(lines[pos]) && !ITEM_RE.test(lines[pos])) pos++;
    let p = pos;
    while (p > group.line + 1 && lines[p - 1].trim() === "") p--;
    const ins = [];
    if (lines[p - 1] !== undefined && lines[p - 1].trim() !== "") ins.push("");
    ins.push(...add);
    if (p < lines.length && lines[p].trim() !== "") ins.push("");
    lines.splice(p, 0, ...ins);
}

const oneLine = (s) => String(s == null ? "" : s).replace(/[\r\n]+/g, " ").replace(/\s+$/, "").replace(/^\s+/, "");

function today() {
    const d = new Date();
    return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// The card's text as one line, without "- ", optionally without its leading tags.
function bodyOf(raw, dropTags) {
    let s = raw.split("\n").map((l, i) => (i ? l.trim() : l.replace(/^-\s*/, ""))).join(" ").trim();
    if (dropTags) while (TAG_RE.test(s)) s = s.replace(TAG_RE, "").trim();
    return s;
}

const undoStack = [];

function applyOp(op) {
    if (READONLY) throw new OpError(403, "The board is read-only (--readonly).");
    const { eol, lines } = readBacklog();
    const before = lines.join(eol);
    const board = parseBacklog(lines);
    const need = () => {
        const loc = locate(lines, op.start, String(op.raw || ""));
        if (!loc) throw new OpError(409, STALE);
        return loc;
    };
    let message;

    switch (op.op) {
        case "add": {
            const text = oneLine(op.text);
            if (!text) throw new OpError(400, "The text is empty.");
            insertInGroup(lines, findGroup(board, op.col, op.group), ["- " + text], null);
            message = "Added";
            break;
        }
        case "edit": {
            const loc = need();
            const text = oneLine(op.text);
            if (!text) throw new OpError(400, "The text is empty; use Delete to remove the card.");
            const here = groupOfLine(board, loc.start);
            const moving = op.col !== undefined && here &&
                (op.col !== here.col.name || (op.group || "") !== here.group.name);
            if (!moving) {
                lines.splice(loc.start, loc.end - loc.start + 1, "- " + text);
                message = "Saved";
            } else {
                removeRange(lines, loc.start, loc.end);
                insertInGroup(lines, findGroup(parseBacklog(lines), op.col, op.group), ["- " + text], null);
                message = "Saved and moved";
            }
            break;
        }
        case "move": {
            const loc = need();
            const moved = lines.slice(loc.start, loc.end + 1);
            const anchorRaw = op.before && String(op.before.raw || "");
            if (anchorRaw && anchorRaw === moved.join("\n")) return { message: "", changed: false };
            removeRange(lines, loc.start, loc.end);
            const after = parseBacklog(lines);
            let anchor = null;
            if (anchorRaw) {
                anchor = locate(lines, -1, anchorRaw);
                if (!anchor) throw new OpError(409, STALE);
            }
            insertInGroup(lines, findGroup(after, op.col, op.group), moved, anchor);
            message = "Moved";
            break;
        }
        case "done": {
            const loc = need();
            const here = groupOfLine(board, loc.start);
            if (here && DONE_COLUMN.test(here.col.name)) throw new OpError(400, "It is already in Done.");
            const text = bodyOf(lines.slice(loc.start, loc.end + 1).join("\n"), true);
            removeRange(lines, loc.start, loc.end);
            const after = parseBacklog(lines);
            const doneCol = after.columns.find((c) => DONE_COLUMN.test(c.name));
            if (!doneCol) throw new OpError(409, "BACKLOG.md has no Done section.");
            const g = doneCol.groups[0];
            const first = g.items[0];
            insertInGroup(lines, g, [`- ${today()}\u3000${text}`], first ? { start: first.start } : null);
            message = "Moved to Done";
            break;
        }
        case "delete": {
            const loc = need();
            removeRange(lines, loc.start, loc.end);
            message = "Deleted";
            break;
        }
        default:
            throw new OpError(400, "unknown op");
    }

    // An emptied inbox gets its bare "-" back: the slot for typing a line in VS Code.
    const inbox = parseBacklog(lines).columns.find((c) => INBOX_COLUMN.test(c.name));
    if (inbox && inbox.count === 0 && inbox.groups[0] && inbox.groups[0].placeholder === null)
        insertInGroup(lines, inbox.groups[0], ["-"], null);

    const after = lines.join(eol);
    if (after === before) return { message: "", changed: false };
    writeBacklog(after);
    undoStack.push({ before, after });
    if (undoStack.length > 30) undoStack.shift();
    return { message, changed: true };
}

function undo() {
    if (READONLY) throw new OpError(403, "The board is read-only (--readonly).");
    const top = undoStack[undoStack.length - 1];
    if (!top) throw new OpError(409, "Nothing to undo.");
    const now = fs.readFileSync(BACKLOG, "utf8");
    if (now !== top.after) {
        undoStack.length = 0;
        throw new OpError(409, "BACKLOG.md changed after that write, so it cannot be undone automatically (use git to recover).");
    }
    undoStack.pop();
    writeBacklog(top.before);
    return { message: "Undone", changed: true };
}

// ---- git ------------------------------------------------------------------------------------

function git(argv) {
    try {
        return execFileSync("git", argv, { cwd: PROJECT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).replace(/\r/g, "");
    } catch {
        return null;
    }
}

function logLines(text) {
    if (!text) return [];
    return text.trim().split("\n").filter(Boolean).map((l) => {
        const [hash, date, ...rest] = l.split("\x1f");
        return { hash, date, subject: rest.join("\x1f") };
    });
}

const FMT = "--format=%h\x1f%ad\x1f%s";

function gitState() {
    const head = (git(["rev-parse", "--short", "HEAD"]) || "").trim();
    const branch = (git(["rev-parse", "--abbrev-ref", "HEAD"]) || "").trim();
    const aheadRaw = git(["rev-list", "--count", "@{u}..HEAD"]);
    const tags = (git(["for-each-ref", "--sort=-creatordate",
        "--format=%(refname:short)\x1f%(creatordate:short)\x1f%(objectname:short)", "refs/tags"]) || "")
        .trim().split("\n").filter(Boolean).map((l) => {
            const [name, date, hash] = l.split("\x1f");
            return { name, date, hash };
        });
    const last = tags.find((t) => t.name.startsWith("release-")) || tags[0];
    const sinceTag = last ? logLines(git(["log", FMT, "--date=short", `${last.name}..HEAD`])) : [];
    const backlogLog = logLines(git(["log", FMT, "--date=short", "-n", "30", "--", "BACKLOG.md"]));
    const dirty = (git(["status", "--porcelain", "--", "BACKLOG.md"]) || "").trim() !== "";
    return {
        head, branch,
        ahead: aheadRaw === null ? null : Number(aheadRaw.trim()),
        tags: tags.slice(0, 12), lastTag: last || null, sinceTag, backlogLog, backlogDirty: dirty,
        tagCommits: tagCommitCounts(tags),
    };
}

// Commits each release tag added since the one before it. Recomputed only when the tag list
// changes, since the page polls every 3 s and this is one git call per tag.
let tagCountCache = { key: "", counts: {} };
function tagCommitCounts(tags) {
    const releases = tags.filter((t) => t.name.startsWith("release-")).sort((a, b) => a.name.localeCompare(b.name));
    const key = releases.map((t) => t.name + "@" + t.hash).join(",");
    if (key === tagCountCache.key) return tagCountCache.counts;
    const counts = {};
    releases.forEach((t, i) => {
        const range = i ? `${releases[i - 1].name}..${t.name}` : t.name;
        const n = git(["rev-list", "--count", "--no-merges", range]);
        if (n !== null) counts[t.name] = Number(n.trim());
    });
    tagCountCache = { key, counts };
    return counts;
}

function commitDetail(hash) {
    if (!/^[0-9a-f]{7,40}$/.test(hash)) return null;
    const out = git(["show", "--stat=100", "--date=iso", "--format=%H%n%ad%n%n%B", hash]);
    return out === null ? null : out.slice(0, 20000);
}

// ---- notes ----------------------------------------------------------------------------------

function noteFile(kind, name) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) return null;
    const dir = kind === "mem" ? MEMORY : kind === "handoff" ? HANDOFF : kind === "sys" ? SYSTEMS : null;
    if (!dir) return null;
    const file = path.join(dir, name + ".md");
    return fs.existsSync(file) ? file : null;
}

function listNotes(dir) {
    try { return fs.readdirSync(dir).filter((f) => /^[a-z0-9][a-z0-9-]*\.md$/.test(f)).map((f) => f.slice(0, -3)); }
    catch { return []; }
}

// ---- docs: one page per system, and the milestones --------------------------------------------

// A system page starts with a frontmatter block (title, area, status, since, related), then a
// one-sentence summary paragraph. Returns what the Systems tab needs; the page text is fetched on
// open (/api/note?kind=sys).
function readSystems() {
    let files;
    try { files = fs.readdirSync(SYSTEMS).filter((f) => /^[a-z0-9][a-z0-9-]*\.md$/.test(f)); }
    catch { return { list: [], sig: "none" }; }
    let sig = files.length;
    const list = files.map((f) => {
        const file = path.join(SYSTEMS, f);
        sig += ":" + fs.statSync(file).mtimeMs;
        const text = fs.readFileSync(file, "utf8").replace(/\r/g, "");
        const fm = /^---\n([\s\S]*?)\n---\n/.exec(text);
        const meta = {};
        if (fm) for (const l of fm[1].split("\n")) {
            const m = /^(\w+):\s*(.*)$/.exec(l);
            if (m) meta[m[1]] = m[2].trim();
        }
        const body = fm ? text.slice(fm[0].length) : text;
        const summary = (body.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith("#")) || "").replace(/\n/g, " ");
        return {
            id: f.slice(0, -3), title: meta.title || f.slice(0, -3), area: meta.area || "Other",
            status: meta.status || "", since: meta.since || "",
            related: (meta.related || "").split(/,\s*/).filter(Boolean), summary,
        };
    });
    return { list, sig: String(sig) };
}

// MILESTONES.md: every "## " is one release, newest first. A heading "<tag> · <date>" names a
// release tag; any other heading ("Not tagged yet", "Earlier") is shown as it is. The first bold line is
// the theme, "- " lines are the items.
function readMilestones() {
    let text, sig;
    try { text = fs.readFileSync(MILESTONES, "utf8").replace(/\r/g, ""); sig = String(fs.statSync(MILESTONES).mtimeMs); }
    catch { return { intro: [], list: [], sig: "none" }; }
    const out = { intro: [], list: [], sig };
    let cur = null;
    for (const line of text.split("\n")) {
        if (/^# /.test(line)) continue;
        if (/^## /.test(line)) {
            const head = line.slice(3).trim();
            const m = /^(\S+)\s*·\s*(\d{4}-\d{2}-\d{2})$/.exec(head);
            cur = { heading: head, tag: m ? m[1] : null, date: m ? m[2] : null, theme: "", items: [], notes: [] };
            out.list.push(cur);
            continue;
        }
        const t = line.trim();
        if (!t) continue;
        if (!cur) { out.intro.push(t); continue; }
        const bold = /^\*\*(.+)\*\*$/.exec(t);
        if (bold && !cur.theme) cur.theme = bold[1];
        else if (/^- /.test(t)) cur.items.push(t.slice(2));
        else cur.notes.push(t);
    }
    return out;
}

// ---- state ----------------------------------------------------------------------------------

function state() {
    let lines, mtime;
    try {
        lines = readBacklog().lines;
        mtime = fs.statSync(BACKLOG).mtimeMs;
    } catch {
        return { error: "BACKLOG.md not found at " + BACKLOG };
    }
    const board = parseBacklog(lines);
    // Mark which references actually resolve, so the page does not offer dead links.
    for (const c of board.columns) for (const g of c.groups) for (const it of g.items)
        for (const r of it.refs) r.ok = !!noteFile(r.kind, r.name);
    const g = gitState();
    // Every note name that resolves, so the page can also link a reference written mid-sentence.
    const notes = { mem: listNotes(MEMORY), handoff: listNotes(HANDOFF), sys: listNotes(SYSTEMS) };
    const top = undoStack[undoStack.length - 1];
    const systems = readSystems();
    const milestones = readMilestones();
    return {
        board, git: g, notes, mtime, editable: !READONLY, canUndo: !!top,
        systems: systems.list, milestones,
        version: `${mtime}:${g.head}:${g.ahead}:${undoStack.length}:${systems.sig}:${milestones.sig}`,
    };
}

// ---- server ---------------------------------------------------------------------------------

function send(res, code, type, body) {
    res.writeHead(code, { "Content-Type": type + "; charset=utf-8", "Cache-Control": "no-store" });
    res.end(body);
}

const json = (res, code, obj) => send(res, code, "application/json", JSON.stringify(obj));

// Only this page may talk to the server: the Host must be ours (no DNS rebinding) and a write
// must come from our own origin with a JSON body (a plain form post from another site cannot).
function hostOk(req) {
    return [`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host || "");
}
function writeOk(req) {
    const origin = req.headers.origin || "";
    return [`http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`].includes(origin) &&
        /^application\/json/.test(req.headers["content-type"] || "");
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        req.setEncoding("utf8");
        req.on("data", (d) => {
            body += d;
            if (body.length > 65536) { reject(new OpError(413, "too large")); req.destroy(); }
        });
        req.on("end", () => resolve(body));
        req.on("error", reject);
    });
}

async function handleWrite(req, res, fn) {
    if (!writeOk(req)) return json(res, 403, { error: "Only edits sent by the board page itself are accepted." });
    try {
        const body = await readBody(req);
        const result = fn(body ? JSON.parse(body) : {});
        json(res, 200, { ...state(), result });
    } catch (e) {
        const status = e instanceof OpError ? e.status : e instanceof SyntaxError ? 400 : 500;
        json(res, status, { error: e.message || String(e) });
    }
}

function serve() {
    const server = http.createServer((req, res) => {
        if (!hostOk(req)) return send(res, 403, "text/plain", "forbidden");
        const url = new URL(req.url, "http://127.0.0.1");
        if (req.method === "POST") {
            if (url.pathname === "/api/op") return handleWrite(req, res, (op) => applyOp(op));
            if (url.pathname === "/api/undo") return handleWrite(req, res, () => undo());
            return send(res, 404, "text/plain", "not found");
        }
        if (req.method !== "GET") return send(res, 405, "text/plain", "method not allowed");
        if (url.pathname === "/") {
            try { return send(res, 200, "text/html", fs.readFileSync(PAGE, "utf8")); }
            catch { return send(res, 500, "text/plain", "page.html missing: " + PAGE); }
        }
        if (url.pathname === "/api/state") return json(res, 200, state());
        if (url.pathname === "/api/note") {
            const file = noteFile(url.searchParams.get("kind") || "", url.searchParams.get("name") || "");
            if (!file) return send(res, 404, "text/plain", "not found");
            return send(res, 200, "text/plain", fs.readFileSync(file, "utf8"));
        }
        if (url.pathname === "/api/commit") {
            const out = commitDetail(url.searchParams.get("hash") || "");
            return out === null ? send(res, 404, "text/plain", "not found") : send(res, 200, "text/plain", out);
        }
        send(res, 404, "text/plain", "not found");
    });
    server.on("error", (e) => {
        console.error(e.code === "EADDRINUSE" ? `port ${PORT} is in use (another board running?) -- try --port` : e.message);
        process.exit(1);
    });
    server.listen(PORT, "127.0.0.1", () => {
        console.log(`board: http://127.0.0.1:${PORT}  (${READONLY ? "read-only" : "editable"} view of ${path.relative(PROJECT, BACKLOG) || BACKLOG}; Ctrl+C to stop)`);
        if (!fs.existsSync(MEMORY)) console.log(`note: memory folder not found (${MEMORY}); mem: links stay plain text`);
    });
}

module.exports = { parseBacklog, applyOp, undo, locate };

if (require.main === module) {
    if (args.includes("--json")) console.log(JSON.stringify(state(), null, 2));
    else serve();
}
