import type { Config } from "@react-router/dev/config";

import { LANGS, PAGES } from "./app/site";

export default {
  // Static site: no server at runtime. Every listed page is rendered to HTML at build time;
  // any other path falls back to the client router (404 page).
  ssr: false,
  prerender: () => ["/", ...LANGS.flatMap((lang) => PAGES.map((page) => `/${lang}/${page}`))],
} satisfies Config;
