"use client";

import { createContext, type ReactNode, use } from "react";
import { DEFAULT_LOCALE, type Locale } from "./config";
import { dictionaries } from "./dictionaries";

// Only the locale crosses from server to client: dictionaries hold functions, which can't be serialized
const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = () => use(LocaleContext);

/** Dictionary for client components; server components use getT() */
export const useT = () => dictionaries[useLocale()];
