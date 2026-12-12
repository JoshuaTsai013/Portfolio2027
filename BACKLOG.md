# Backlog

The single source of progress: everything unfinished or owed lives here, one item
per line. Details live in `docs/handoff.md` (public), local handoffs
(`.claude/handoff/`, local only) or Claude's memory (marked `mem:`). This file is
public: write accordingly.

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

- [ask] About page intro: a few sentences in your own words on who you are and what you make (placeholder in `app/content/about/intro.<lang>.mdx`)
- [ask] About page "how I work": how much to say about working with AI, then the text (placeholder in `app/content/about/how-i-work.<lang>.mdx`)
- [ask] About page contact: which channel to show (N7 keeps email addresses out of tracked files, so a mailto link needs another way, or use a profile link)
- [ask] At a glance: which key numbers to show (recomputed from the game repo before launch), and whether to add a weapon-modeling row once the hand-modeled vs kit-generated wording is confirmed
- [ask] New name for the co-op game, to keep it apart from the 2024 team SkyFALL; replace the placeholder slug `co-op-game` (`GAME` in `app/site.ts`) and the working title in both locale files before launch

## In progress

- First version (home, co-op game page, dev notes, about, at a glance): game page with 9 feature blocks and 4 notes done; about and at a glance laid out with marked placeholders (branch `about-and-at-a-glance`), waiting on the [ask] items above — `docs/handoff.md` §6

## Waiting on you

### Look

- [look] Game page `/zh-tw/co-op-game/` and notes `/zh-tw/co-op-game/notes/` (and `/en/`), desktop + mobile: the Field Manual look (variables at the top of `app/app.css`), the feature copy (keep all 9 blocks or cut to about 6?), the tagline, and the note wording

- [look] About `/zh-tw/about/` and at a glance `/zh-tw/at-a-glance/` (and `/en/`), desktop + mobile + print preview: the six skill rows and their wording, the evidence links (feature anchors `#feature-<id>` on the game page)
- [ask] Weapon viewer wording: parts named `*_trim` / `*_fitting` were added by a Blender kit after the hand modeling (marked `extras.generated` in the GLB); decide how the viewer shows them (hidden, tinted, or labelled) and the caption

- [look] 3D showcase on the game page: the 7 weapons (`full` files) on a turntable in a CRT frame, a weapon picker, drag to turn, wireframe toggle. Check on a phone and a low-end device (WebGL2 missing or 2 GB memory or less gets the static frame)
- Direction from the scroll prototypes (user, 2026-12-13): keep the hangar camera and the take-apart/rebuild; one weapon per section felt fragmented. Hangar camera: a guided tour of the game's systems inside the hangar model. Take-apart/rebuild: show how the player's 4 weapons and the chassis combine, and the boss's weapon combinations. The real models are now in `public/models/` on `dev` (`hangar/`, `mech/`, `boss/`); prototypes stay at `/proto/` until they use them
- [look] `/proto/hangar/` and `/proto/exploded/` on `dev` now use the real models: the tour flies between the hangar's `cam_<id>` / `interact_<id>` anchors (8 stops, the player mech on the four squad stands); the take-apart page swaps loadouts on the mech's 4 sockets and the boss's 6 mounts. Check on a phone: frame rate in the hangar (about 76k triangles, 258 meshes), and the mech's arm weapons, which point down in the rest pose
- [ask] Hangar tour text: what each stop (Rack, Upgrade, Plugin, Terminal, Launch, Fab, Workshop, Table) is in the game, in your words; the prototype only shows the anchor names
- [todo] `/proto/exploded/`: show the new player mech model Boxy and swap its three chassis the way the weapons swap, once the PC session exports it to `dev`. Pods sit on `socket_BackL/R` (the user's answer, 2026-12-12); hand/pod classes and the mount contract (+Z muzzle, +Y up, origin at the mount face) come from the user's weapon design overview
- [look] In-game look on `dev`: `app/proto/materials.ts` rebuilds the game's layered materials from `docs/game-materials.md` (flat colour per layer, top-down mask blend) and the hangar's plain ones; the hangar tour, take-apart and turntable prototypes use it. Check on a phone: colours against the game, and frame rate in the hangar. Not done yet: the boss's ragged chip edges (soft edges for now), `MAT_HubConcrete` (flat until checked in Unity), the game's watercolour-and-ink pass, and the showcase on the main site (still neutral grey)
- [ask] `MAT_HubConcrete` in the game saves no settings in its material file, so with shader defaults it shows no grime; check in the Unity editor whether that is the intended look (`docs/game-materials.md`, open questions)
- [ask] Weapon display names for the showcase picker (it shows the game's weapon ids for now), in both languages

### Do outside the repo

- [do] Cloudflare Pages: connect the repo once the first prototype page exists; production branch `production`; build `npm run build`; output `build/client`
- [do] Record process footage while working from now on (OBS): Blender modeling/retopo, Unity editor sessions
- [do] Capture list from the local design-log draft (`.claude/drafts/design-log.md`): 7 hand-modeled weapons wireframe + turntable, before/after renders from the Blender backups, F5 CanvasLook comparisons

### Might already be done (check, delete if so)

-

### Known small bugs / tech debt

-

- [do] Rebuild `Mech/Boxy/Boxy.blend` in the game's kit folder: the saved file is older than v10 (narrower legs, still has `Nozzle.Side.L2/R2`), so the site exports the legged Boxy from `Boxy_anim.blend`, which matches the game
- [ask] Wording for the hangar, player mech and boss models: unlike the 7 hand-modeled weapons, they were built by Blender kit scripts (`hub_kit`, `mech_kit`, `boss_kit`), with some hand edits (the hangar's stairs, collision and rack clamps). How should the site credit them?
- [look] Boss mount `hp_FrontL` is tilted about 66 degrees in the source, so the weapon on it sits tilted when attached the in-game way (zero offset under the mount); check it against the game before the take-apart page relies on it

## Next batch (planned, your pick)

- Footage for the game page: trailer plus one clip per feature block (each slot names the shot it needs)
- "How this game came to be" timeline on the game page (2024 team SkyFALL, SkyfallV1, the co-op game) and a separate `/skyfall/` page for the team project (credit the team); screenshots from the old builds
- More dev notes from the local design-log draft (rest of section A, then B art and D code); first person, no chat quotes
- Loop diagram, probably inside a note (source: the game repo's `docs/systems/game-loop.md`)
- Asset pipeline: KTX2 textures once a textured model is added (the weapons use vertex colour only)
- Size-budget check per texture and JS chunk, added to `npm run check` (models have theirs in `npm run models`)
- Install the animation stack (GSAP, Lenis) when it is first needed; the 3D stack (three, React Three Fiber, drei) is in since the game-page showcase

## Later (idea pool)

- **Launch checklist:** set `LAUNCHED = true` in `app/site.ts` (drops `noindex`), build with `VITE_SITE_URL` for absolute canonical/hreflang URLs, recompute game numbers

- **Data:** git-log reader (whitelisted fields only, no emails or names); weapon-data JSON schema + validator
- **Game database** at `/co-op-game/database/` (after the first version ships; new route, so confirm the path first): weapons and plug-ins only at first; generated from the game's export, never hand-edited; only entries flagged public in the export appear (no unannounced bosses, no story); playable items only; stats as relative bars or labelled with the playtest build they come from; per-weapon three.js model viewer, with wireframe + turntable for the 7 hand-modeled weapons. The exporter lives in the game repo and is written by the game project's session (this repo only validates and renders)
- **Video:** ffmpeg H.264 + AV1 encode script
- **Phase 3:** @react-three/rapier, @react-three/xr

## Done (cleared on each release tag)

- 12-13 Game material notes `docs/game-materials.md`; all GLBs re-exported with the vertex mask as `_MASK` (3.45 MB in all, was 2.75: hangar 1.15 MB, boss 177 KB, current mech 219 KB, Boxy 173-402 KB per file; weapons unchanged)
- 12-13 Boxy models for the chassis swap: `boxy/body.glb` (body, arms, back pods; 235 KB) and one file per chassis, `chassis_legs.glb` (146 KB), `chassis_track_a.glb` (heavy tracks, 327 KB), `chassis_track_b.glb` (light tracks, 337 KB); the body goes under a chassis's `socket_Waist` with zero offset. Weapon sockets on both player mechs are now turned so a weapon GLB also goes on with zero offset (the first export needed a 90-degree turn)
- 12-13 Game models for the hangar tour and take-apart pages: `hangar/hangar.glb` (warehouse hub without the range, 781 KB), `mech/player.glb` (current player mech, rigid parts per bone, 147 KB), `boss/boss_ht.glb` + 10 weapon packages in `boss/boss_ht_weapons/` (BossHT, 326 KB in all); `npm run models` now covers them via `assets.json` + `export_kit.py`
- 12-12 Weapon GLBs committed: `public/models/weapons/`, 7 weapons x (`full`, `base`), 455 KB in all, approved by the user (N7)
- 12-12 Weapon model pipeline: `npm run models` exports the 7 hand-modeled weapons from the Blender source (read-only, never saved) to Meshopt GLB; budget 150 KB per file, 1.5 MB total; strips all custom properties
- 12-04 Site restructured game first: `/co-op-game/` game page (tagline, 9 feature blocks, media slots), `/co-op-game/notes/` with 4 first-person notes; role pages and `/skyfall/design/` removed; CLAUDE.md site map updated
- 12-03 Visual direction "Field Manual": paper and ink, amber only for labels and numbers, CRT frames around media
- 12-03 i18n and page skeleton: `/zh-tw/` + `/en/` routes, `/` 302, hreflang, language banner, react-i18next + paired MDX, `check:i18n`, 404 page, noindex until launch; first version = home, game design, about, at a glance

- 12-03 Ported the backlog board from the game project (`npm run board`), English UI, tags `[look] [do] [live] [ask]`
- 12-03 Decided the URL scheme: both languages prefixed, `/` defaults to Traditional Chinese
- 12-03 GitHub repo created (public), first push; Secret Protection and push protection on
- 12-03 Commit author email set to GitHub noreply; pre-commit hook enforces it; GitHub "Keep my email addresses private" on
- 12-03 Project scaffold: React Router 8 static prerender, lint, `npm run check`, pre-commit hook, CLAUDE.md, licenses
