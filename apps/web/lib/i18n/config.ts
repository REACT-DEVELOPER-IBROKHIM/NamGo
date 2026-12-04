import type { Locale } from "@namgo/shared";

export type { Locale };

// Everyone starts in Uzbek until they pick a language; the browser's language is not consulted
export const DEFAULT_LOCALE: Locale = "uz";
export const LOCALE_COOKIE = "lang";

// Each language named in itself, so readers find theirs whatever the page is in. Order is the picker's order
export const LANGUAGE_NAMES: Record<Locale, string> = {
  uz: "Oʻzbekcha",
  ru: "Русский",
  en: "English",
};

export const LOCALES = Object.keys(LANGUAGE_NAMES) as Locale[];

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && Object.hasOwn(LANGUAGE_NAMES, value);
