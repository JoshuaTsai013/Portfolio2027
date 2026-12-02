import i18next, { type i18n } from "i18next";
import { initReactI18next } from "react-i18next";

import type { Lang } from "~/site";
import en from "./locales/en.json";
import zhTw from "./locales/zh-tw.json";

const RESOURCES: Record<Lang, typeof en> = { en, "zh-tw": zhTw };

// One instance per language, created on first use and initialised synchronously, so a
// page can render in either language without switching a shared instance. Prerendering
// may render pages of both languages concurrently; a single changeLanguage() would race.
const instances = new Map<Lang, i18n>();

export function getI18n(lang: Lang): i18n {
  let instance = instances.get(lang);
  if (!instance) {
    instance = i18next.createInstance();
    instance.use(initReactI18next).init({
      lng: lang,
      resources: { [lang]: { translation: RESOURCES[lang] } },
      lowerCaseLng: true, // keep "zh-tw" as written; i18next would otherwise look up "zh-TW"
      fallbackLng: false, // a missing key shows as the key, and the i18n check catches it
      initAsync: false,
      interpolation: { escapeValue: false }, // React escapes
    });
    instances.set(lang, instance);
  }
  return instance;
}

/** Translate outside React (meta functions). */
export function t(lang: Lang, key: string): string {
  return getI18n(lang).t(key);
}
