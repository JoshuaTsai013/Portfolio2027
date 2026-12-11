# Handoff: first version in progress

Written 2026-12-11 for the next Claude session, including cloud sessions that only have
this repository. Read `CLAUDE.md` (rules N1–N9) and `BACKLOG.md` first; this file adds the
context that is otherwise only on the user's machine. The user's own words in chat win
over anything here.

## 1. What a cloud session has and does not have

| Available | Not available (local only, on purpose) |
|---|---|
| This repo, `main` branch | `CLAUDE.local.md` (machine paths, game-folder rules, where game facts come from) |
| `CLAUDE.md`, `BACKLOG.md`, this file | Local drafts: a design log of decisions from the game's development, and the game-page draft |
| All site code, locale files, MDX notes | The game project's repository and its `docs/systems` |
| | Source assets (models, textures, raw video) |

Consequences:
- **No new facts about the game.** N8 requires a source in the game repo for every claim,
  and a cloud session cannot read it. Do not add game facts, numbers, feature status or
  new dev notes. Where text needs a fact, add an `[ask]` item to `BACKLOG.md` and leave a
  visible placeholder. Rewording or restructuring existing, already-sourced text is fine.
- **No asset pipeline work** that needs source assets (`tools/local.config.json` does not
  exist in the cloud).
- Setup: `npm install` (also installs the git hook via `prepare`). The pre-commit hook
  refuses commits unless `git config user.email` is a GitHub noreply address; if it
  refuses, stop and tell the user rather than changing the hook.
- `npm run check` must pass before reporting work as done (N3), and every report that
  changes what a page shows ends with the N4 closing line.

## 2. Where things are

| Stage | Commit |
|---|---|
| Scaffold: React Router 8 static prerender, lint, `npm run check`, pre-commit hook, CLAUDE.md | `3d74f99` |
| Backlog board (`npm run board`), URL scheme: `/zh-tw/` + `/en/`, `/` 302 to `/zh-tw/` | `afd87ad` |
| Tooling fixes; N6 commit-separation rule | `d0c6af5` |
| i18n (react-i18next, paired MDX), pages × 2 languages, hreflang, language banner, 404, noindex | `5706def` |
| Restructure: game page `/co-op-game/` with 9 feature blocks, `/co-op-game/notes/` with 4 notes; role pages removed | `7acd93d` |
| Backlog: game database idea | `71c50ff` |

Nothing is deployed; Cloudflare Pages is not connected yet (`[do]` in BACKLOG).

Page status:
- **Game page, notes list, 4 notes:** written, waiting for the user's review (`[look]` in
  BACKLOG). The game page's "how it came to be" timeline section is still a placeholder.
- **Home:** layout with media slots (no video yet) and entry links; some entries say
  "coming soon".
- **About, at a glance:** layout drafts only (`placeholder` text).

## 3. How the code works (read before changing)

- `app/site.ts`: the one list of languages and pages (`LANGS`, `DEFAULT_LANG`, `GAME`,
  `NOTES`, `PAGES`, `LAUNCHED`, `SITE_URL`). Prerendering (`react-router.config.ts`), nav and
  hreflang all read it. `GAME = "co-op-game"` is a placeholder slug until the game has its
  new name.
- `app/routes.ts`: `/` (language-root fallback), `:lang` layout, pages, `*` 404.
- `app/i18n/instance.ts`: one i18next instance per language, initialised synchronously
  (prerender renders languages concurrently). Locale JSON in `app/i18n/locales/`; game
  page feature blocks are under `game.features.*`.
- `app/content/`: long text as `<name>.<lang>.mdx`, rendered with `<Content name lang />`.
  Notes are `app/content/notes/<slug>.<lang>.mdx`; their list metadata is in the locale files
  under `notes.items.<slug>`.
- `app/meta.ts`: `pageMeta()` gives title, description, canonical, hreflang, and `noindex`
  while `LAUNCHED` is false.
- `app/components/language.tsx`: the "switch language" banner via `useSyncExternalStore`
  (server snapshot null, so static HTML has no banner); choice kept in localStorage
  `lang-choice`.
- `app/app.css`: the "Field Manual" look (paper and ink, amber only for labels and numbers,
  CRT frames around media). Tunable values are CSS variables at the top.
- Checks: `tools/check-i18n.mjs` (key and MDX pairing), `tools/check-prerender.mjs`
  (visible text, `<html lang>`, hreflang count), `tools/postbuild.mjs` (404.html from the
  SPA fallback).

## 4. Decided (do not re-ask)

- **Game first, not résumé first.** The game page introduces the co-op game like a game's
  own page: tagline, trailer, short feature blocks. No problem/decision/result cards; the
  user found them too résumé-like. Recruiter framing lives only on `/at-a-glance/`.
- **Dev notes** are first person, tagged design / art / code. They show outputs
  (decisions, recordings, before/after), never quotes from chat logs.
- **Three products, kept apart:** the 2024 team SkyFALL (team credited; models, character
  animation and UI art were teammates'), SkyfallV1, and the co-op game (gets a new name).
- **Visual direction:** "Field Manual", chosen by the user over two alternatives.
- **Taste is the user's call.** When a visual choice comes up, offer 2–3 named options with
  one-line trade-offs; never say one "looks better".

## 5. Open with the user

- The game's new name (replaces the `co-op-game` slug and the working title; `[ask]` in BACKLOG).
- Game page: the tagline; keep all 9 feature blocks or cut to about 6; feature voice
  (in-world, no "I").
- Weapons wording: a phrasing that separates hand-modeled weapons from kit-generated ones
  was suggested; confirm with the user before publishing any wording about it.
- About page: how much to say about working with AI. The user decides; ask.

## 6. Next steps

1. **About page:** who the user is, how they work (including the AI-collaboration note,
   length decided by the user), contact. Bilingual, MDX pair under `app/content/`.
2. **At a glance:** one printable page, a skill → evidence table where every row links to
   proof (notes, video). Numbers about the game are recomputed from the game repo right
   before launch, so in a cloud session leave them as marked placeholders.
3. Then the "Next batch" list in `BACKLOG.md` (footage slots, timeline, `/skyfall/` team page,
   more notes; the notes need local sources).

## 7. Rules that are easy to break here

- `BACKLOG.md` is English only: no Chinese or pinyin, even when pointing at a Chinese file
  (name the file or an ASCII section id instead).
- Commits: tooling (board, hooks, `.gitignore`, `.claude/`) separate from site work (N6).
  Commit and push `main` only when the user asks. Never push `production`.
- Both languages in the same change: every locale key and MDX file in English and
  Traditional Chinese (`npm run check:i18n`).
- New routes or renamed slugs: ask first (N9); URLs are public.
- Public repo: no absolute local paths, email addresses or other people's names in
  tracked files (N7).

## 8. Starting values (check the files; the user may have changed them)

- `LAUNCHED = false`, `DEFAULT_LANG = "zh-tw"`, `GAME = "co-op-game"`,
  `NOTES = ["route-pacing", "weapon-upgrades", "plug-ins", "hammer"]`
- `public/_redirects`: `/ /zh-tw/ 302`
- Pre-commit size limit 5 MB; prerender check minimum 10 visible characters; board port 4747
