import "server-only";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { cache } from "react";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { type Dictionary, dictionaries } from "./dictionaries";

// Saved choice, else the default. Cached so a render reads the request once
export const getLocale = cache(async (): Promise<Locale> => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(saved) ? saved : DEFAULT_LOCALE;
});

export const getT = async (): Promise<Dictionary> => dictionaries[await getLocale()];

/** generateMetadata for a page whose title is one dictionary string */
export const titleFrom = (pick: (t: Dictionary) => string) => async (): Promise<Metadata> => ({
  title: pick(await getT()),
});
