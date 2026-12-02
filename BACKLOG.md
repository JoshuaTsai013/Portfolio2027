# Backlog

The single source of progress: everything unfinished or owed lives here, one item
per line. Details live in linked handoffs (`.claude/handoff/`, local only) or
Claude's memory (marked `mem:`). This file is public: write accordingly.

**How to use**
- Drop anything into "Inbox": one line, no ordering.
- "In progress" holds at most 3 items. Finish one before adding a fourth.
- On every release tag: clear "Done" and sort the Inbox into the sections below.

**Tags:** `[look]` needs you to look in a browser/phone · `[do]` needs you to act
outside the repo (dashboards, accounts) · `[live]` affects the production site ·
`[ask]` ask before starting

**Board:** `npm run board` shows this file as a kanban at http://127.0.0.1:4747 and
edits it in place.

---

## Inbox

-

## In progress

-

## Waiting on you

### Look

-

### Do outside the repo

- [do] Cloudflare Pages: connect the repo once the first prototype page exists; production branch `production`; build `npm run build`; output `build/client`
- [do] Record process footage while working from now on (OBS): Blender modeling/retopo, Unity editor sessions
- [do] Capture list from the local design-log draft (`.claude/drafts/design-log.md`): 7 hand-modeled weapons wireframe + turntable, before/after renders from the Blender backups, F5 CanvasLook comparisons

### Might already be done (check, delete if so)

-

### Known small bugs / tech debt

-

## Next batch (planned, your pick)

- [ask] Visual direction for the site (the brief suggests the game's amber CRT look); the skeleton is deliberately plain
- Game design page content: loop diagram, decision cards, playtest changes
- Timeline content for `/skyfall/`: 2024 team SkyFALL (credit the team), SkyfallV1, NetworkSkyFall; screenshots from the old builds
- Pick design-log entries for the site and rewrite them as first-person decision cards (no chat quotes)
- Asset pipeline: gltf-transform (Meshopt + KTX2) reading source assets via `tools/local.config.json`
- Size-budget check per model, texture and JS chunk, added to `npm run check`
- Install the 3D and animation stack when the first 3D page starts

## Later (idea pool)

- **Launch checklist:** set `LAUNCHED = true` in `app/site.ts` (drops `noindex`), build with `VITE_SITE_URL` for absolute canonical/hreflang URLs, recompute game numbers

- **Data:** git-log reader (whitelisted fields only, no emails or names); weapon-data JSON schema + validator
- **Video:** ffmpeg H.264 + AV1 encode script
- **Phase 3:** @react-three/rapier, @react-three/xr

## Done (cleared on each release tag)

- 12-03 i18n and page skeleton: `/zh-tw/` + `/en/` routes, `/` 302, hreflang, language banner, react-i18next + paired MDX, `check:i18n`, 404 page, noindex until launch; first version = home, game design, about, at a glance

- 12-03 Ported the backlog board from the game project (`npm run board`), English UI, tags `[look] [do] [live] [ask]`
- 12-03 Decided the URL scheme: both languages prefixed, `/` defaults to Traditional Chinese
- 12-03 GitHub repo created (public), first push; Secret Protection and push protection on
- 12-03 Commit author email set to GitHub noreply; pre-commit hook enforces it; GitHub "Keep my email addresses private" on
- 12-03 Project scaffold: React Router 8 static prerender, lint, `npm run check`, pre-commit hook, CLAUDE.md, licenses
