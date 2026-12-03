import { createElement, type ComponentType } from "react";

import type { Lang } from "~/site";

// Long-form text lives in MDX, one file per language: `<name>.<lang>.mdx`, e.g.
// notes/hammer.zh-tw.mdx + notes/hammer.en.mdx. `npm run check:i18n` fails when a pair
// is incomplete. Loaded eagerly while the site is small; switch to lazy imports when
// content grows enough to matter for the bundle.
const modules = import.meta.glob<{ default: ComponentType }>("./**/*.mdx", { eager: true });

/**
 * Renders one MDX content file in one language. The MDX components are module-level and
 * stable, so looking one up during render does not recreate it (createElement keeps the
 * lint rule against components made in render from misreading the lookup as creation).
 */
export function Content({ name, lang }: { name: string; lang: Lang }) {
  const mod = modules[`./${name}.${lang}.mdx`];
  if (!mod) throw new Error(`Missing content: ${name}.${lang}.mdx`);
  return createElement(mod.default);
}
