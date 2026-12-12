import { type RouteConfig, index, route } from "@react-router/dev/routes";

import { GAME } from "./site";

// Every content page sits under a language prefix (/zh-tw/..., /en/...); the list of
// pages to prerender is in app/site.ts. `/` only forwards to the default language.
export default [
  index("routes/language-root.tsx"),
  route(":lang", "routes/lang-layout.tsx", [
    index("routes/home.tsx"),
    route(GAME, "routes/game.tsx"),
    route(`${GAME}/notes`, "routes/notes.tsx"),
    route(`${GAME}/notes/:note`, "routes/note.tsx"),
    route("about", "routes/about.tsx"),
    route("at-a-glance", "routes/at-a-glance.tsx"),
  ]),
  // Scroll-driven 3D prototypes (dev branch only; see app/proto/list.ts).
  route("proto", "routes/proto-index.tsx"),
  route("proto/:name", "routes/proto.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
