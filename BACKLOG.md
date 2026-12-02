# Backlog

The single source of progress: everything unfinished or owed lives here, one item
per line. Details live in linked handoffs (`.claude/handoff/`, local only) or
Claude's memory (marked `mem:`). This file is public: write accordingly.

**How to use**
- Drop anything into "Inbox": one line, no ordering.
- "In progress" holds at most 3 items. Finish one before adding a fourth.
- On every release tag: clear "Done" and sort the Inbox into the sections below.

**Tags:** `[look]` needs you to look in a browser/phone · `[hands]` needs you to act
in an external dashboard · `[live]` affects the production site · `[ask]` ask
before starting

---

## Inbox

-

## In progress

-

## Waiting on you

### Look

-

### Hands-on outside the repo

- [hands] Create the GitHub repo (public); turn on secret scanning and push protection
- [hands] Cloudflare Pages: connect the repo; production branch `production`; build `npm run build`; output `build/client`

### Might already be done (check, delete if so)

-

### Known small bugs / tech debt

-

## Next batch (planned, your pick)

- [ask] URL scheme for the two languages (e.g. `/en/…` and `/zh-tw/…`, which is the default at `/`)
- i18n setup: react-i18next + paired MDX, plus a check that both languages have the same keys and pages
- Asset pipeline: gltf-transform (Meshopt + KTX2) reading source assets via `tools/local.config.json`
- Size-budget check per model, texture and JS chunk, added to `npm run check`
- Install the 3D and animation stack when the first 3D page starts

## Later (idea pool)

- **Data:** git-log reader (whitelisted fields only, no emails or names); weapon-data JSON schema + validator
- **Video:** ffmpeg H.264 + AV1 encode script
- **Phase 3:** @react-three/rapier, @react-three/xr
- **Tooling:** local kanban board for this file (only when the VS Code preview gets crowded)

## Done (cleared on each release tag)

- 12-03　Commit author email set to GitHub noreply; pre-commit hook enforces it; GitHub "Keep my email addresses private" on
- 12-03　Project scaffold: React Router 8 static prerender, lint, `npm run check`, pre-commit hook, CLAUDE.md, licenses
