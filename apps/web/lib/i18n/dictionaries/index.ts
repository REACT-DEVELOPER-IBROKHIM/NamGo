import type { Locale } from "../config";
import { type Dictionary, en } from "./en";
import { ru } from "./ru";
import { uz } from "./uz";

export type { Dictionary };

export const dictionaries: Record<Locale, Dictionary> = { en, uz, ru };
