import "server-only";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale, matchLocale } from "./config";
import { type Dictionary, dictionaries } from "./dictionaries";

// Saved choice first, then the browser's languages. Cached so a render reads the request once
export const getLocale = cache(async (): Promise<Locale> => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  return matchLocale((await headers()).get("accept-language")) ?? DEFAULT_LOCALE;
});

export const getT = async (): Promise<Dictionary> => dictionaries[await getLocale()];

/** generateMetadata for a page whose title is one dictionary string */
export const titleFrom = (pick: (t: Dictionary) => string) => async (): Promise<Metadata> => ({
  title: pick(await getT()),
});
