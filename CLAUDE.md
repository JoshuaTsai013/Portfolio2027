# Portfolio2027

Personal portfolio site for a 3D game developer / technical artist. The flagship piece
is the user's own mech game, SkyFall (Unity HDRP; HDRP cannot build to WebGL, so all
web 3D is rebuilt in three.js). Bilingual: English and Traditional Chinese.

**Stack:** Vite, React, TypeScript, React Router 8 in framework mode with `ssr: false` +
`prerender: true` (static HTML at build time, no runtime server). Planned: three.js,
React Three Fiber, drei, postprocessing, detect-gpu; gltf-transform (Meshopt meshes,
KTX2 textures); GSAP + Lenis for all animation and scrolling; MDX + react-i18next.
Phase 3: @react-three/rapier, @react-three/xr. Off-site tools: a Unity weapon-data
exporter (lives in the game repo), a git-log reader, ffmpeg (H.264 + AV1).
**Deploy:** Cloudflare Pages from the `production` branch; video on YouTube or R2.

**This repo is PUBLIC.** Git history cannot be taken back once pushed. Source assets
live outside the repo. Machine-local paths, private links and the game-folder rules
are in `CLAUDE.local.md` (gitignored, auto-loaded): read it before touching the game
project.

## Commands

| Purpose | Command | Notes |
|---|---|---|
| Dev server | `npm run dev` | |
| Type check | `npm run typecheck` | Runs `react-router typegen` first |
| Lint | `npm run lint` | |
| Build | `npm run build` | Output: `build/client` (deployable static files); postbuild copies the SPA fallback to `404.html` |
| i18n check | `npm run check:i18n` | Locale files have the same non-empty keys; every `app/content/**/<name>.<lang>.mdx` exists in both languages |
| Prerender check | `npm run check:prerender` | After build. Fails if a page has no visible text, or a language page has the wrong `<html lang>` or misses hreflang links |
| **All checks** | `npm run check` | typecheck + lint + i18n + build + prerender check. Required by N3 |
| Preview build | `npm run preview` | Serves `build/client` |
| Game models | `npm run models` | Blender (headless) + gltf-transform: the weapons in `tools/models/weapons.json` and the hangar, player mechs (current + Boxy body and chassis) and boss in `tools/models/assets.json` to `public/models/`. `npm run models -- mech boss` runs only those jobs. Needs `tools/local.config.json` (local only); fails over a budget in those files or if a file holds a local path |
| Install git hook | `npm install` | `prepare` sets `core.hooksPath .githooks` |
| Backlog board | `npm run board` | Kanban of BACKLOG.md at http://127.0.0.1:4747; edits the file in place. Test against a copy with `--file <copy>` |
| Deploy | **Never.** | The user pushes `production` (N2) |

## Rules (N1–N9)

Cite as "per N5". Each rule must stay checkable; a rule that is always broken is
worse than none — propose a fix instead of skipping it silently.

- **N1 Language.** Code, comments, identifiers, commit messages and all project docs
  (CLAUDE.md, BACKLOG.md, `docs/`, `.claude/reference/`) are in English. Talk with the
  user in Traditional Chinese or English. Site content ships in both languages.
- **N2 Never do.** Deploy (push to `production`, `wrangler deploy`, `wrangler pages
  deploy`); change Cloudflare, DNS or GitHub settings; read or write `.env*` or
  `.dev.vars*`.
- **N3 What "verified" means.** `npm run check` passing is required, not sufficient.
  Screenshots can show overflow, overlap and clipping. Whether it looks good or an
  animation feels smooth is the user's call. A red check is evidence; a green one is
  not "verified".
- **N4 Mandatory closing line.** When a change affects what the page shows or how it
  behaves, end the report with: `Not tested in a browser — please check <page>
  (desktop + mobile; for 3D pages also a low-end device).`
- **N5 Generated files are not hand-edited.** `public/models/`, `public/textures/`,
  `public/video/`, `app/data/generated/`, `package-lock.json`, `.react-router/`,
  `build/`. Regenerate them with the command that produced them.
- **N6 Commits.** Commit only when the user asks. Messages: short, lowercase,
  imperative (`add project card grid`). Stage explicit paths, never `git add -A`.
  Push `main` only when asked. Releasing (fast-forward `production`, tag
  `release-YYYYMMDD`) is done by the user; Claude may prepare the commands. Steps
  owed to the user go in BACKLOG.md, not commit messages. Project-management tooling
  (the board, git hooks, `.gitignore`, `.claude/` tools and settings) gets its own
  commits, separate from site work; site work may share a commit with its BACKLOG.md
  updates.
- **N7 Public repo.** The first time a new kind of file is committed (binary, JSON
  exported from the game repo, git-log output, images), show the user its contents
  first. Tracked files never contain absolute local paths, email addresses or other
  people's names; local paths go in `tools/local.config.json` or `CLAUDE.local.md`.
  Commits are authored with the GitHub noreply address only (the pre-commit hook
  checks `git config user.email`).
  Only the user's own work is committed: no third-party models, textures or fonts
  whose license forbids redistribution. Strip EXIF from images.
- **N8 Honest content.** Show only the user's own work. Facts about SkyFall come
  from the game repo in the order given in `CLAUDE.local.md` (its `docs/systems`, then
  its BACKLOG, then git log/tags, then the brief). No claim without a source; if one
  is missing, add a `[ask]` item to BACKLOG.md instead of writing it.
- **N9 Ask before moving things.** Before renaming, moving or deleting a file, or
  changing a URL or route, ask, and list its references with `git grep` first.

## Where to read first

| Situation | Read |
|---|---|
| Starting work, wrapping up, "what's next?" | `BACKLOG.md` |
| Anything touching the game project or source assets | `CLAUDE.local.md` |
| Writing about SkyFall | `CLAUDE.local.md` § where game facts come from |
| Adding a page | Add it to `PAGES` in `app/site.ts` (prerender list) and `app/routes.ts`; its `title`/`description` keys to both locale files; long text as paired MDX under `app/content/` |
| Adding a dev note | Its slug to `NOTES` in `app/site.ts`; `notes.items.<slug>` keys (title, description, tag, date, status, media) to both locale files; body as `app/content/notes/<slug>.<lang>.mdx` |

## Load-bearing invariants

These break silently and surface later.

- **URLs are public identity.** Routes, slugs and the language prefix are linked from
  outside and indexed; changing one needs a redirect (`_redirects`).
- **URL scheme (decided 2026-12-03).** Every content page has a language prefix:
  `/en/...` and `/zh-tw/...`, with the same English slug in both (no Chinese slugs).
  `/` has no content: `_redirects` sends it to the default language with a **302**
  (currently `/zh-tw/`). It is 302, not 301, so the default stays a one-line change:
  browsers cache 301s. No automatic redirect by browser language; offer a "switch
  language" banner instead. `<html lang>` is `en` / `zh-Hant-TW`; every page links its
  counterpart with `hreflang`, plus `x-default` pointing at `/`.
- **Site map (revised 2026-12-04: game first, not role pages).** Paths under each
  language prefix: `/` home (video, a line about the user, entry points) ·
  `/co-op-game/` the co-op game introduced like a game page (tagline, trailer, feature
  blocks, a "how it came to be" timeline: 2024 team SkyFALL → SkyfallV1 → the co-op game)
  · `/co-op-game/notes/` + `/co-op-game/notes/<slug>/` first-person dev notes, tagged
  design / art / code · `/skyfall/` the 2024 team project on its own, team credited ·
  `/lab/` + `/lab/<slug>/` · `/work/` · `/about/` · `/at-a-glance/` (one printable text
  page with a skill → evidence table; the only page written for recruiters). The co-op
  game gets a new name, separate from the team SkyFALL; `co-op-game` (`GAME` in
  `app/site.ts`) is a placeholder slug to replace before launch. Slugs name the content,
  never a number.
- **Credit the team.** In the 2024 SkyFALL, models, character animation and UI
  graphic source assets were made by teammates; only Unity work, level design,
  version control and system integration were the user's. Never present team assets
  as the user's.
- **Both languages stay paired.** Every translation key and every MDX page exists in
  English and Traditional Chinese.
- **The weapon-data JSON shape is a contract** between the Unity exporter (game repo)
  and this site. Renaming a field makes data vanish from pages without an error.
- **Asset budgets.** Each file under 5 MB (the pre-commit hook enforces this; the
  site's own budgets will be tighter). Low-end GPUs must still get a working page.
- **Pushed history is permanent.** A leaked secret is rotated, not rewritten away.
