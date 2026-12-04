import type { Locale } from "@namgo/shared";

export type { Locale };

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "lang";

// Each language named in itself, so readers find theirs whatever the page is in
export const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  uz: "Oʻzbekcha",
  ru: "Русский",
};

export const LOCALES = Object.keys(LANGUAGE_NAMES) as Locale[];

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && Object.hasOwn(LANGUAGE_NAMES, value);

/** First supported language in an Accept-Language header, by preference. "uz-Cyrl" maps to our Latin Uzbek. */
export function matchLocale(acceptLanguage: string | null): Locale | undefined {
  return acceptLanguage
    ?.split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { lang: tag.split("-")[0].toLowerCase(), q: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter(({ q }) => q > 0)
    .sort((a, b) => b.q - a.q)
    .map(({ lang }) => lang)
    .find(isLocale);
}
